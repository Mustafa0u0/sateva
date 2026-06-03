import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../constants.dart';
import '../models/session.dart';

typedef SessionProvider = Session? Function();
typedef SessionUpdater = Future<void> Function(Session? session);

class ApiException implements Exception {
  ApiException(this.message, this.status, {this.fields});

  final String message;
  final int status;
  final Map<String, String>? fields;

  bool get isUnauthorized => status == 401;
  bool get isNetwork => status == 0;

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({
    String? baseUrl,
    http.Client? client,
    SessionProvider? sessionProvider,
    SessionUpdater? onSessionUpdate,
  })  : baseUrl = _stripTrailingSlashes(baseUrl ?? AppConfig.apiBaseUrl),
        _client = client ?? http.Client(),
        _sessionProvider = sessionProvider,
        _onSessionUpdate = onSessionUpdate;

  static String _stripTrailingSlashes(String url) {
    var end = url.length;
    while (end > 0 && url.codeUnitAt(end - 1) == 0x2F) {
      end--;
    }
    return url.substring(0, end);
  }

  final String baseUrl;
  final http.Client _client;
  final SessionProvider? _sessionProvider;
  final SessionUpdater? _onSessionUpdate;

  Future<void>? _refreshInFlight;

  Future<T> request<T>(
    String path, {
    String method = 'GET',
    Object? body,
    Map<String, String>? query,
    required T Function(dynamic data) decode,
    bool authenticated = false,
  }) {
    return _doRequest(
      path,
      method: method,
      body: body,
      query: query,
      decode: decode,
      authenticated: authenticated,
      isRetry: false,
    );
  }

  Future<T> _doRequest<T>(
    String path, {
    String method = 'GET',
    Object? body,
    Map<String, String>? query,
    required T Function(dynamic data) decode,
    bool authenticated = false,
    bool isRetry = false,
  }) async {
    final uri = Uri.parse('$baseUrl$path').replace(
      queryParameters: query == null || query.isEmpty ? null : query,
    );

    final headers = <String, String>{
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    };

    if (authenticated) {
      final token = _sessionProvider?.call()?.accessToken;
      if (token != null && token.isNotEmpty) {
        headers['Authorization'] = 'Bearer $token';
      }
    }

    http.Response response;
    try {
      if (method == 'GET') {
        response = await _client
            .get(uri, headers: headers)
            .timeout(AppConfig.requestTimeout);
      } else {
        final encodedBody = body == null ? null : jsonEncode(body);
        switch (method) {
          case 'POST':
            response = await _client
                .post(uri, headers: headers, body: encodedBody)
                .timeout(AppConfig.requestTimeout);
            break;
          case 'PATCH':
            response = await _client
                .patch(uri, headers: headers, body: encodedBody)
                .timeout(AppConfig.requestTimeout);
            break;
          case 'PUT':
            response = await _client
                .put(uri, headers: headers, body: encodedBody)
                .timeout(AppConfig.requestTimeout);
            break;
          case 'DELETE':
            response = await _client
                .delete(uri, headers: headers, body: encodedBody)
                .timeout(AppConfig.requestTimeout);
            break;
          default:
            throw ApiException('Unsupported HTTP method: $method', 0);
        }
      }
    } on TimeoutException {
      debugPrint('[ApiClient] TIMEOUT $method $uri');
      throw ApiException(ErrorMessages.timeout, 0);
    } catch (e, stack) {
      debugPrint('[ApiClient] NETWORK $method $uri -> $e');
      debugPrint('$stack');
      throw ApiException(ErrorMessages.network, 0);
    }

    if (response.statusCode == 401 && authenticated && !isRetry) {
      final refreshed = await _attemptRefresh();
      if (refreshed) {
        return _doRequest<T>(
          path,
          method: method,
          body: body,
          query: query,
          decode: decode,
          authenticated: authenticated,
          isRetry: true,
        );
      }
    }

    dynamic data;
    if (response.body.isNotEmpty) {
      try {
        data = jsonDecode(response.body);
      } catch (e) {
        if (response.statusCode < 200 || response.statusCode >= 300) {
          throw ApiException(
            'Server error (${response.statusCode})',
            response.statusCode,
          );
        }
        rethrow;
      }
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw _exceptionFromResponse(response.statusCode, data);
    }
    return decode(data);
  }

  Future<bool> _attemptRefresh() async {
    final session = _sessionProvider?.call();
    if (session == null || session.refreshToken.isEmpty) return false;

    _refreshInFlight ??= _doRefresh(session.refreshToken).whenComplete(() {
      _refreshInFlight = null;
    });

    try {
      await _refreshInFlight;
      final updated = _sessionProvider?.call();
      return updated != null && updated.accessToken.isNotEmpty;
    } catch (_) {
      await _onSessionUpdate?.call(null);
      return false;
    }
  }

  Future<void> _doRefresh(String refreshToken) async {
    final uri = Uri.parse('$baseUrl${ApiPaths.refresh}');
    http.Response response;
    try {
      response = await _client
          .post(
            uri,
            headers: const {
              'Accept': 'application/json',
              'Content-Type': 'application/json',
            },
            body: jsonEncode({'refresh_token': refreshToken}),
          )
          .timeout(AppConfig.requestTimeout);
    } on TimeoutException {
      throw ApiException(ErrorMessages.timeout, 0);
    } catch (_) {
      throw ApiException(ErrorMessages.network, 0);
    }

    if (response.statusCode < 200 || response.statusCode >= 300) {
      final data = response.body.isEmpty ? null : jsonDecode(response.body);
      throw _exceptionFromResponse(response.statusCode, data);
    }

    final data = jsonDecode(response.body) as Map<String, dynamic>;
    final newSession = Session.fromJson(data);
    await _onSessionUpdate?.call(newSession);
  }

  ApiException _exceptionFromResponse(int status, dynamic data) {
    final fields = <String, String>{};
    String message = ErrorMessages.generic;
    if (data is Map) {
      if (data['error'] != null) message = '${data['error']}';
      if (data['fields'] is Map) {
        (data['fields'] as Map).forEach(
          (k, v) => fields['$k'] = '$v',
        );
      }
    }
    if (status == 401) message = ErrorMessages.unauthorized;
    return ApiException(
      message,
      status,
      fields: fields.isEmpty ? null : fields,
    );
  }
}

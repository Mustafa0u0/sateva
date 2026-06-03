import 'dart:async';
import 'dart:convert';

import 'package:http/http.dart' as http;

import 'models.dart';

const String defaultApiUrl = String.fromEnvironment(
  'MOBILE_API_URL',
  defaultValue: 'https://admin.keepcar.fr/mobile-api',
);

class ApiException implements Exception {
  ApiException(this.message, this.status, {this.fields});

  final String message;
  final int status;
  final Map<String, String>? fields;

  @override
  String toString() => message;
}

class MobileApiClient {
  MobileApiClient({http.Client? client, String? baseUrl})
    : _client = client ?? http.Client(),
      baseUrl = (baseUrl ?? defaultApiUrl).replaceAll(RegExp(r'/$'), '');

  final http.Client _client;
  final String baseUrl;

  Future<T> _request<T>(
    String path, {
    String method = 'GET',
    Object? body,
    String? accessToken,
    required T Function(dynamic data) decode,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    final headers = <String, String>{
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      if (accessToken != null) 'Authorization': 'Bearer $accessToken',
    };

    late http.Response response;
    try {
      response = await _client
          .send(
            http.Request(method, uri)
              ..headers.addAll(headers)
              ..body = body == null ? '' : jsonEncode(body),
          )
          .then(http.Response.fromStream)
          .timeout(const Duration(seconds: 15));
    } on TimeoutException {
      throw ApiException('Request timed out while connecting to $baseUrl', 0);
    } catch (_) {
      throw ApiException('Could not connect to $baseUrl', 0);
    }

    final data = response.body.isEmpty ? null : jsonDecode(response.body);
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final fields = <String, String>{};
      if (data is Map && data['fields'] is Map) {
        (data['fields'] as Map).forEach(
          (key, value) => fields['$key'] = '$value',
        );
      }
      throw ApiException(
        data is Map && data['error'] != null
            ? '${data['error']}'
            : 'Request failed',
        response.statusCode,
        fields: fields.isEmpty ? null : fields,
      );
    }
    return decode(data);
  }

  Future<void> register(Map<String, dynamic> payload) => _request<void>(
    '/api/mobile/auth/register',
    method: 'POST',
    body: payload,
    decode: (_) {},
  );

  Future<MobileSession> login(Map<String, dynamic> payload) =>
      _request<MobileSession>(
        '/api/mobile/auth/login',
        method: 'POST',
        body: payload,
        decode: (data) => MobileSession.fromJson(data as Map<String, dynamic>),
      );

  Future<MobileSession> refresh(String refreshToken) => _request<MobileSession>(
    '/api/mobile/auth/refresh',
    method: 'POST',
    body: {'refresh_token': refreshToken},
    decode: (data) => MobileSession.fromJson(data as Map<String, dynamic>),
  );

  Future<(MobileUser, MobileDevice)> me(String accessToken) =>
      _request<(MobileUser, MobileDevice)>(
        '/api/mobile/auth/me',
        accessToken: accessToken,
        decode: (data) {
          final map = data as Map<String, dynamic>;
          return (
            MobileUser.fromJson(map['user'] as Map<String, dynamic>),
            MobileDevice.fromJson(map['device'] as Map<String, dynamic>),
          );
        },
      );

  Future<MobileUser> updateProfile(
    String accessToken,
    Map<String, dynamic> payload,
  ) => _request<MobileUser>(
    '/api/mobile/auth/profile',
    method: 'PATCH',
    accessToken: accessToken,
    body: payload,
    decode: (data) => MobileUser.fromJson(
      (data as Map<String, dynamic>)['user'] as Map<String, dynamic>,
    ),
  );

  Future<List<PackageItem>> listPackages(String accessToken) =>
      _request<List<PackageItem>>(
        '/api/mobile/catalog/packages',
        accessToken: accessToken,
        decode: (data) => ((data as Map<String, dynamic>)['packages'] as List)
            .map((item) => PackageItem.fromJson(item as Map<String, dynamic>))
            .toList(),
      );

  Future<List<PurchaseItem>> listPurchases(String accessToken) =>
      _request<List<PurchaseItem>>(
        '/api/mobile/purchases',
        accessToken: accessToken,
        decode: (data) => ((data as Map<String, dynamic>)['purchases'] as List)
            .map((item) => PurchaseItem.fromJson(item as Map<String, dynamic>))
            .toList(),
      );

  Future<Map<String, dynamic>> createPayPalOrder(
    String accessToken,
    String packageId, {
    required String returnUrl,
    required String cancelUrl,
  }) => _request<Map<String, dynamic>>(
    '/api/mobile/payments/paypal/orders',
    method: 'POST',
    accessToken: accessToken,
    body: {
      'package_id': packageId,
      'return_url': returnUrl,
      'cancel_url': cancelUrl,
    },
    decode: (data) =>
        (data as Map<String, dynamic>)['order'] as Map<String, dynamic>,
  );

  Future<PurchaseItem> capturePayPalOrder(
    String accessToken,
    String providerOrderId,
  ) => _request<PurchaseItem>(
    '/api/mobile/payments/paypal/orders/$providerOrderId/capture',
    method: 'POST',
    accessToken: accessToken,
    decode: (data) => PurchaseItem.fromJson(
      (data as Map<String, dynamic>)['order'] as Map<String, dynamic>,
    ),
  );

  Future<Map<String, dynamic>> provisionVpnProfile(
    String accessToken,
    String orderId,
  ) => _request<Map<String, dynamic>>(
    '/api/mobile/purchases/$orderId/vpn-profile',
    method: 'POST',
    accessToken: accessToken,
    decode: (data) =>
        (data as Map<String, dynamic>)['profile'] as Map<String, dynamic>,
  );

  Future<UsageSession> activatePurchase(String accessToken, String orderId) =>
      _request<UsageSession>(
        '/api/mobile/purchases/$orderId/activate',
        method: 'POST',
        accessToken: accessToken,
        decode: (data) => UsageSession.fromJson(
          (data as Map<String, dynamic>)['session'] as Map<String, dynamic>,
        ),
      );

  Future<UsageSession> getUsage(String accessToken, String orderId) =>
      _request<UsageSession>(
        '/api/mobile/purchases/$orderId/usage',
        accessToken: accessToken,
        decode: (data) => UsageSession.fromJson(data as Map<String, dynamic>),
      );
}

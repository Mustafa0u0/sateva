import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import 'models.dart';

class SessionStore {
  static const _sessionKey = 'sateva_flutter_session';
  static const _deviceIdKey = 'sateva_flutter_device_id';
  static const _pendingOrderKey = 'sateva_pending_paypal_order';

  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  Future<MobileSession?> loadSession() async {
    final raw = await _storage.read(key: _sessionKey);
    if (raw == null || raw.isEmpty) return null;
    return MobileSession.fromJson(jsonDecode(raw) as Map<String, dynamic>);
  }

  Future<void> saveSession(MobileSession session) =>
      _storage.write(key: _sessionKey, value: jsonEncode(session.toJson()));

  Future<void> clearSession() => _storage.delete(key: _sessionKey);

  Future<String?> readDeviceId() => _storage.read(key: _deviceIdKey);

  Future<void> saveDeviceId(String value) =>
      _storage.write(key: _deviceIdKey, value: value);

  Future<String?> readPendingOrder() => _storage.read(key: _pendingOrderKey);

  Future<void> savePendingOrder(String value) =>
      _storage.write(key: _pendingOrderKey, value: value);

  Future<void> clearPendingOrder() => _storage.delete(key: _pendingOrderKey);
}

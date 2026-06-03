import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../constants.dart';
import '../models/session.dart';

class SessionStore {
  SessionStore({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  Future<Session?> loadSession() async {
    final raw = await _storage.read(key: StorageKeys.session);
    if (raw == null || raw.isEmpty) return null;
    try {
      return Session.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } catch (_) {
      await _storage.delete(key: StorageKeys.session);
      return null;
    }
  }

  Future<void> saveSession(Session session) => _storage.write(
        key: StorageKeys.session,
        value: jsonEncode(session.toJson()),
      );

  Future<void> clearSession() => _storage.delete(key: StorageKeys.session);

  Future<bool> isOnboardingDone() async {
    final raw = await _storage.read(key: StorageKeys.onboardingDone);
    return raw == 'true';
  }

  Future<void> markOnboardingDone() =>
      _storage.write(key: StorageKeys.onboardingDone, value: 'true');

  Future<String?> readDeviceId() => _storage.read(key: StorageKeys.deviceId);

  Future<void> saveDeviceId(String value) =>
      _storage.write(key: StorageKeys.deviceId, value: value);

  Future<String?> readPendingPaypalOrder() =>
      _storage.read(key: StorageKeys.pendingPaypalOrder);

  Future<void> savePendingPaypalOrder(String value) =>
      _storage.write(key: StorageKeys.pendingPaypalOrder, value: value);

  Future<void> clearPendingPaypalOrder() =>
      _storage.delete(key: StorageKeys.pendingPaypalOrder);

  Future<String?> readLocale() => _storage.read(key: StorageKeys.locale);

  Future<void> saveLocale(String value) =>
      _storage.write(key: StorageKeys.locale, value: value);

  Future<String?> readThemeMode() => _storage.read(key: StorageKeys.themeMode);

  Future<void> saveThemeMode(String value) =>
      _storage.write(key: StorageKeys.themeMode, value: value);

  /// Wipes everything — session, onboarding flag, locale, device id, cached
  /// pending PayPal order, catalog cache. Used by the "Sign out" flow.
  Future<void> wipeAll() async {
    await _storage.delete(key: StorageKeys.session);
    await _storage.delete(key: StorageKeys.onboardingDone);
    await _storage.delete(key: StorageKeys.deviceId);
    await _storage.delete(key: StorageKeys.pendingPaypalOrder);
    await _storage.delete(key: StorageKeys.locale);
    await _storage.delete(key: StorageKeys.cachedCatalog);
    await _storage.delete(key: StorageKeys.themeMode);
  }
}

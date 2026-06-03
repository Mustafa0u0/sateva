import 'dart:io';

import 'package:device_info_plus/device_info_plus.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:uuid/uuid.dart';

import 'session_store.dart';

class DevicePayloadBuilder {
  DevicePayloadBuilder(this._store);

  final SessionStore _store;
  final DeviceInfoPlugin _deviceInfo = DeviceInfoPlugin();
  final Uuid _uuid = const Uuid();

  Future<Map<String, dynamic>> build() async {
    final packageInfo = await PackageInfo.fromPlatform();
    final externalId = await _getOrCreateDeviceId();

    if (Platform.isIOS) {
      final info = await _deviceInfo.iosInfo;
      return {
        'external_device_id': externalId,
        'device_name': info.name,
        'manufacturer': 'Apple',
        'model': info.utsname.machine,
        'platform': 'ios',
        'os_version': info.systemVersion,
        'app_version': packageInfo.version,
        'push_token': null,
      };
    }

    final info = await _deviceInfo.androidInfo;
    return {
      'external_device_id': externalId,
      'device_name': info.device,
      'manufacturer': info.manufacturer,
      'model': info.model,
      'platform': 'android',
      'os_version': info.version.release,
      'app_version': packageInfo.version,
      'push_token': null,
    };
  }

  Future<String> _getOrCreateDeviceId() async {
    final existing = await _store.readDeviceId();
    if (existing != null && existing.isNotEmpty) return existing;
    final created = '${Platform.operatingSystem}-${_uuid.v4()}';
    await _store.saveDeviceId(created);
    return created;
  }
}

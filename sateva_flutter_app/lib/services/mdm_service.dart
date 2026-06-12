import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

/// Bridge to the native MDM layer. On an MDM-managed Sateva broadcast device the
/// native side reports `isManagedDevice == true`; on every end-customer phone (and
/// on simulators) it returns false, so the hidden Device Status screen is never
/// reachable and the normal app experience is completely unchanged.
///
/// Every method degrades gracefully: a missing native handler or any platform
/// error resolves to a safe default rather than throwing.
class MdmService {
  MdmService({MethodChannel? channel})
      : _channel = channel ?? const MethodChannel(_channelName);

  static const String _channelName = 'com.sateva.mobile/mdm';

  final MethodChannel _channel;

  /// True only on a device that has been enrolled into MDM. Defaults to false on
  /// any error or when the native handler is absent.
  Future<bool> isManagedDevice() async {
    try {
      final result = await _channel.invokeMethod<bool>('isManagedDevice');
      return result ?? false;
    } catch (e) {
      debugPrint('MDM isManagedDevice check failed (treating as unmanaged): $e');
      return false;
    }
  }

  /// Device-local status snapshot (WiFi/VPN/hotspot/usage). Returns an empty map
  /// when unavailable so the UI can render placeholders.
  Future<Map<String, dynamic>> getDeviceStatus() async {
    try {
      final result = await _channel.invokeMapMethod<String, dynamic>('getDeviceStatus');
      return result ?? const {};
    } catch (e) {
      debugPrint('MDM getDeviceStatus failed: $e');
      return const {};
    }
  }

  /// Bounce the upstream WiFi connection (staff action). No-op off-device.
  Future<void> restartWifi() => _invokeVoid('restartWifi');

  /// Reset the WireGuard tunnel (staff action). No-op off-device.
  Future<void> restartVpn() => _invokeVoid('restartVpn');

  Future<void> _invokeVoid(String method) async {
    try {
      await _channel.invokeMethod<void>(method);
    } catch (e) {
      debugPrint('MDM $method failed: $e');
    }
  }
}

import 'package:flutter/services.dart';

class WireGuardController {
  static const MethodChannel _channel = MethodChannel(
    'com.sateva.mobile/wireguard',
  );

  Future<void> configure(String configContent) =>
      _channel.invokeMethod<void>('configure', {'config': configContent});

  Future<void> connect() => _channel.invokeMethod<void>('connect');

  Future<void> disconnect() => _channel.invokeMethod<void>('disconnect');

  Future<String> getState() async {
    final state = await _channel.invokeMethod<String>('getState');
    return state ?? 'disconnected';
  }
}

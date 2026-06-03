import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

enum TunnelState {
  disconnected,
  connecting,
  connected,
  disconnecting,
  unknown,
}

TunnelState _parseState(String raw) {
  switch (raw.toLowerCase()) {
    case 'connected':
    case 'up':
      return TunnelState.connected;
    case 'connecting':
      return TunnelState.connecting;
    case 'disconnecting':
      return TunnelState.disconnecting;
    case 'disconnected':
    case 'down':
      return TunnelState.disconnected;
    default:
      return TunnelState.unknown;
  }
}

class TunnelService {
  TunnelService({MethodChannel? channel})
      : _channel = channel ?? const MethodChannel(_channelName);

  static const String _channelName = 'com.sateva.mobile/wireguard';

  final MethodChannel _channel;
  final StreamController<TunnelState> _controller =
      StreamController<TunnelState>.broadcast();

  Timer? _pollTimer;
  TunnelState _lastEmitted = TunnelState.unknown;

  Stream<TunnelState> get stream => _controller.stream;
  TunnelState get current => _lastEmitted;

  void start() {
    _poll();
    _scheduleNext();
  }

  void stop() {
    _pollTimer?.cancel();
    _pollTimer = null;
  }

  Future<void> dispose() async {
    stop();
    await _controller.close();
  }

  Future<void> configure(String configContent) async {
    await _channel.invokeMethod<void>('configure', {'config': configContent});
    await _refreshNow();
  }

  Future<bool> requestPermission() async {
    try {
      final res = await _channel.invokeMethod<bool>('requestVpnPermission');
      return res ?? false;
    } catch (e) {
      debugPrint('VPN permission request method channel failed: $e');
      return false;
    }
  }

  Future<void> connect() async {
    _emit(TunnelState.connecting);
    try {
      await _channel.invokeMethod<void>('connect');
    } catch (e) {
      debugPrint('Tunnel connect failed: $e');
      await _refreshNow();
      rethrow;
    }
    await _refreshNow();
  }

  Future<void> disconnect() async {
    _emit(TunnelState.disconnecting);
    try {
      await _channel.invokeMethod<void>('disconnect');
    } catch (e) {
      debugPrint('Tunnel disconnect failed: $e');
      await _refreshNow();
      rethrow;
    }
    await _refreshNow();
  }

  Future<void> _refreshNow() async {
    try {
      final raw = await _channel.invokeMethod<String>('getState') ?? '';
      _emit(_parseState(raw));
    } catch (_) {
      _emit(TunnelState.unknown);
    }
  }

  void _scheduleNext() {
    _pollTimer?.cancel();
    final interval = _lastEmitted == TunnelState.connecting ||
            _lastEmitted == TunnelState.disconnecting
        ? const Duration(seconds: 2)
        : const Duration(seconds: 10);
    _pollTimer = Timer(interval, () {
      _poll();
      _scheduleNext();
    });
  }

  Future<void> _poll() async {
    await _refreshNow();
  }

  void _emit(TunnelState state) {
    if (state == _lastEmitted) return;
    _lastEmitted = state;
    if (!_controller.isClosed) _controller.add(state);
  }
}

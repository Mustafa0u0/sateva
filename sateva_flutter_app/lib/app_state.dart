import 'dart:async';

import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'api/auth_api.dart';
import 'api/catalog_api.dart';
import 'api/devices_api.dart';
import 'api/payments_api.dart';
import 'api/purchases_api.dart';
import 'models/purchase.dart';
import 'models/session.dart';
import 'models/usage.dart';
import 'models/user.dart';
import 'services/catalog_cache.dart';
import 'services/device_payload_builder.dart';
import 'services/location_service.dart';
import 'services/mdm_service.dart';
import 'services/session_store.dart';
import 'services/tunnel_service.dart';

class AppState extends ChangeNotifier {
  AppState({
    required this.sessionStore,
    required this.tunnel,
    ApiClient? apiClient,
  }) {
    apiClient ??= ApiClient(
      sessionProvider: () => _session,
      onSessionUpdate: _handleSessionUpdate,
    );
    api = apiClient;
    auth = AuthApi(apiClient);
    catalog = CatalogApi(apiClient);
    purchases = PurchasesApi(apiClient);
    payments = PaymentsApi(apiClient);
    devices = DevicesApi(apiClient);
    catalogCache = CatalogCache(api: catalog);
    devicePayload = DevicePayloadBuilder(sessionStore);
    location = LocationService();
    mdm = MdmService();
  }

  final SessionStore sessionStore;
  final TunnelService tunnel;

  late final ApiClient api;
  late final AuthApi auth;
  late final CatalogApi catalog;
  late final PurchasesApi purchases;
  late final PaymentsApi payments;
  late final DevicesApi devices;
  late final CatalogCache catalogCache;
  late final DevicePayloadBuilder devicePayload;
  late final LocationService location;
  late final MdmService mdm;

  Session? _session;
  List<Purchase> _purchases = const [];
  TunnelState _tunnelState = TunnelState.unknown;
  Usage? _currentUsage;
  bool _bootstrapped = false;
  bool _onboardingDone = false;
  String _locale = 'en';
  String _themeMode = 'light';

  StreamSubscription<TunnelState>? _tunnelSub;

  Session? get session => _session;
  User? get user => _session?.user;
  bool get isAuthenticated => _session != null;
  List<Purchase> get purchasesList => _purchases;
  TunnelState get tunnelState => _tunnelState;
  Usage? get currentUsage => _currentUsage;
  bool get bootstrapped => _bootstrapped;
  bool get onboardingDone => _onboardingDone;
  String get locale => _locale;
  String get themeMode => _themeMode;

  ThemeMode get themeModeEnum {
    switch (_themeMode) {
      case 'light':
        return ThemeMode.light;
      case 'dark':
        return ThemeMode.dark;
      default:
        return ThemeMode.system;
    }
  }

  Purchase? get activePurchase {
    for (final p in _purchases) {
      if (p.isActivated && !p.voucherIsDisabled) return p;
    }
    return null;
  }

  PlanLifecycleState get lifecycleState {
    if (_tunnelState == TunnelState.connected) {
      return PlanLifecycleState.inUse;
    }
    final active = activePurchase;
    if (active == null) {
      final anyExpired = _purchases.any((p) => p.voucherIsDisabled);
      if (anyExpired && _purchases.every((p) => !p.isActivated || p.voucherIsDisabled)) {
        return PlanLifecycleState.expired;
      }
      return PlanLifecycleState.none;
    }
    return PlanLifecycleState.paused;
  }

  Future<void> bootstrap() async {
    _session = await sessionStore.loadSession();
    _onboardingDone = await sessionStore.isOnboardingDone();
    final storedLocale = await sessionStore.readLocale();
    if (storedLocale != null && storedLocale.isNotEmpty) _locale = storedLocale;

    final storedTheme = await sessionStore.readThemeMode();
    if (storedTheme != null && storedTheme.isNotEmpty) _themeMode = storedTheme;

    _tunnelSub = tunnel.stream.listen(_handleTunnelState);
    tunnel.start();

    if (_session != null) {
      // Refresh user/device from server, but don't block boot on it.
      unawaited(_refreshIdentity());
      unawaited(refreshPurchases());
      unawaited(pushLocationIfGranted());
    }

    _bootstrapped = true;
    notifyListeners();
  }

  Future<void> markOnboardingDone() async {
    if (_onboardingDone) return;
    _onboardingDone = true;
    await sessionStore.markOnboardingDone();
    notifyListeners();
  }

  Future<void> setLocale(String value) async {
    if (_locale == value) return;
    _locale = value;
    await sessionStore.saveLocale(value);
    notifyListeners();
  }

  Future<void> setThemeMode(String value) async {
    if (_themeMode == value) return;
    _themeMode = value;
    await sessionStore.saveThemeMode(value);
    notifyListeners();
  }

  Future<void> signIn(Session session) async {
    await _handleSessionUpdate(session);
    await refreshPurchases();
    unawaited(pushLocationIfGranted());
  }

  /// Pushes the current device location to the backend if the user has
  /// already granted permission. No-op when permission is missing — never
  /// triggers the system prompt.
  Future<void> pushLocationIfGranted() async {
    if (!isAuthenticated) return;
    if (!await location.isGranted()) return;
    final payload = await location.getPayload();
    if (payload == null) return;
    try {
      await devices.updateLocation(payload);
    } catch (e) {
      debugPrint('Location push failed: $e');
    }
  }

  Future<void> signOut() async {
    await sessionStore.wipeAll();
    _session = null;
    _purchases = const [];
    _currentUsage = null;
    _onboardingDone = false;
    notifyListeners();
  }

  Future<void> _handleSessionUpdate(Session? session) async {
    _session = session;
    if (session == null) {
      await sessionStore.clearSession();
    } else {
      await sessionStore.saveSession(session);
    }
    notifyListeners();
  }

  Future<void> _refreshIdentity() async {
    try {
      final (user, device) = await auth.me();
      final current = _session;
      if (current != null) {
        _session = current.copyWith(user: user, device: device);
        await sessionStore.saveSession(_session!);
        notifyListeners();
      }
    } catch (e) {
      debugPrint('Identity refresh failed: $e');
    }
  }

  Future<void> refreshPurchases() async {
    if (!isAuthenticated) return;
    try {
      _purchases = await purchases.list();
      notifyListeners();
    } catch (e) {
      debugPrint('Purchases refresh failed: $e');
    }
  }

  Future<void> refreshUsage() async {
    final order = activePurchase;
    if (order == null) {
      _currentUsage = null;
      notifyListeners();
      return;
    }
    try {
      _currentUsage = await purchases.getUsage(order.id);
      notifyListeners();
    } catch (e) {
      debugPrint('Usage refresh failed: $e');
    }
  }

  Future<void> setActiveUsage(Usage usage) async {
    _currentUsage = usage;
    notifyListeners();
  }

  void _handleTunnelState(TunnelState state) {
    _tunnelState = state;
    notifyListeners();
  }

  @override
  void dispose() {
    _tunnelSub?.cancel();
    tunnel.dispose();
    super.dispose();
  }
}

class AppStateScope extends InheritedNotifier<AppState> {
  const AppStateScope({
    super.key,
    required AppState state,
    required super.child,
  }) : super(notifier: state);

  static AppState of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppStateScope>();
    assert(scope != null, 'AppStateScope.of called outside the AppStateScope tree');
    return scope!.notifier!;
  }

  static AppState read(BuildContext context) {
    final scope = context.getInheritedWidgetOfExactType<AppStateScope>();
    assert(scope != null, 'AppStateScope.read called outside the AppStateScope tree');
    return scope!.notifier!;
  }
}

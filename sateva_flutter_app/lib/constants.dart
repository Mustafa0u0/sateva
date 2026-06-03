class AppConfig {
  const AppConfig._();

  static const String apiBaseUrl = String.fromEnvironment(
    'MOBILE_API_URL',
    defaultValue: 'https://admin.keepcar.fr/mobile-api',
  );

  static const Duration requestTimeout = Duration(seconds: 15);
}

class ApiPaths {
  const ApiPaths._();

  // Auth
  static const String register = '/api/mobile/auth/register';
  static const String login = '/api/mobile/auth/login';
  static const String refresh = '/api/mobile/auth/refresh';
  static const String me = '/api/mobile/auth/me';
  static const String profile = '/api/mobile/auth/profile';

  // Catalog
  static const String catalogPackages = '/api/mobile/catalog/packages';

  // Purchases
  static const String purchases = '/api/mobile/purchases';
  static String purchaseVpnProfile(String orderId) =>
      '/api/mobile/purchases/$orderId/vpn-profile';
  static String purchaseActivate(String orderId) =>
      '/api/mobile/purchases/$orderId/activate';
  static String purchaseUsage(String orderId) =>
      '/api/mobile/purchases/$orderId/usage';

  // Payments
  static const String paypalOrders = '/api/mobile/payments/paypal/orders';
  static String paypalCapture(String providerOrderId) =>
      '/api/mobile/payments/paypal/orders/$providerOrderId/capture';

  // Devices
  static const String deviceLocation = '/api/mobile/devices/current/location';
  static const String devicePhoto = '/api/mobile/devices/current/photo';
}

class DeepLinks {
  const DeepLinks._();

  static const String scheme = 'satevaflutter';
  static const String paypalReturn = 'satevaflutter://payments/paypal/return';
  static const String paypalCancel = 'satevaflutter://payments/paypal/cancel';
}

class StorageKeys {
  const StorageKeys._();

  static const String session = 'sateva_flutter_session';
  static const String deviceId = 'sateva_flutter_device_id';
  static const String pendingPaypalOrder = 'sateva_pending_paypal_order';
  static const String onboardingDone = 'sateva_onboarding_done';
  static const String locale = 'sateva_locale';
  static const String cachedCatalog = 'sateva_cached_catalog';
  static const String themeMode = 'sateva_theme_mode';
}

class ErrorMessages {
  const ErrorMessages._();

  static const String network =
      "Couldn't reach the server. Check your connection and try again.";
  static const String timeout =
      'The server took too long to respond. Try again in a moment.';
  static const String unauthorized = 'Your session ended. Please sign in again.';
  static const String generic = 'Something went wrong on our side. Try again.';
}

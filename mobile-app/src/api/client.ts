export type MobileDevice = {
  id: string;
  external_device_id: string;
  model: string;
  platform: string;
  os_version: string;
  wireguard_ip_cidr?: string | null;
  location_city?: string | null;
  location_region?: string | null;
  location_country?: string | null;
  location_label?: string | null;
};

export type MobileSession = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: {
    id: string;
    full_name: string;
    phone: string;
    email?: string | null;
    preferred_language?: string;
  };
  device: MobileDevice;
};

export type RegistrationResult = {
  message: string;
  user: MobileSession['user'];
  device: MobileDevice;
};

export type PackageItem = {
  id: string;
  hotspot_plan_id: number;
  code: string;
  name: string;
  description?: string | null;
  up_mbps: number;
  down_mbps: number;
  validity_seconds: number;
  bytes_quota?: number | null;
  price: number;
  currency: string;
};

export type PurchaseItem = {
  id: string;
  status: string;
  amount: number;
  currency: string;
  provider_order_id?: string | null;
  package_name: string;
  voucher_code?: string | null;
  voucher_status?: string | null;
  wireguard_ip_cidr?: string | null;
  activated_at?: string | null;
  created_at: string;
};

export type UsageSession = {
  id: number;
  plan: string;
  client_ip: string;
  expires_at: string;
  bytes_used: number;
  bytes_quota?: number | null;
  remaining_time: number;
  remaining_bytes?: number | null;
  voucher_code?: string;
};

type ApiErrorFieldMap = Record<string, string>;

const API_URL = process.env.EXPO_PUBLIC_MOBILE_API_URL || 'http://localhost:3010';
const REQUEST_TIMEOUT_MS = 10000;

class ApiError extends Error {
  status: number;
  details: unknown;
  fields?: ApiErrorFieldMap;

  constructor(message: string, status: number, details: unknown, fields?: ApiErrorFieldMap) {
    super(message);
    this.status = status;
    this.details = details;
    this.fields = fields;
  }
}

const request = async <T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string
): Promise<T> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(options.headers || {})
      }
    });
  } catch (error) {
    clearTimeout(timeoutId);

    if ((error as Error).name === 'AbortError') {
      throw new ApiError(`Request timed out while connecting to ${API_URL}`, 0, null);
    }

    throw new ApiError(`Could not connect to ${API_URL}`, 0, null);
  }

  clearTimeout(timeoutId);

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(
      data?.error || 'Request failed',
      response.status,
      data?.details,
      data?.fields
    );
  }

  return data as T;
};

export const mobileApi = {
  register: (payload: unknown) =>
    request<RegistrationResult>('/api/mobile/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  login: (payload: unknown) =>
    request<MobileSession>('/api/mobile/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),

  refresh: (refreshToken: string) =>
    request<MobileSession>('/api/mobile/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken })
    }),

  me: (accessToken: string) =>
    request<{ user: MobileSession['user']; device: MobileDevice }>(
      '/api/mobile/auth/me',
      { method: 'GET' },
      accessToken
    ),

  updateProfile: (
    accessToken: string,
    payload: {
      full_name?: string;
      email?: string | null;
      preferred_language?: string;
    }
  ) =>
    request<{ user: MobileSession['user'] }>(
      '/api/mobile/auth/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(payload)
      },
      accessToken
    ),

  listPackages: (accessToken: string) =>
    request<{ packages: PackageItem[] }>('/api/mobile/catalog/packages', { method: 'GET' }, accessToken),

  updateLocation: (
    accessToken: string,
    location: {
      latitude: number;
      longitude: number;
      accuracy?: number | null;
      city?: string | null;
      region?: string | null;
      country?: string | null;
      label?: string | null;
    }
  ) =>
    request<{ device: MobileDevice & { location_lat?: number; location_lng?: number } }>(
      '/api/mobile/devices/current/location',
      {
        method: 'POST',
        body: JSON.stringify(location)
      },
      accessToken
    ),

  listPurchases: (accessToken: string) =>
    request<{ purchases: PurchaseItem[] }>('/api/mobile/purchases', { method: 'GET' }, accessToken),

  createPayPalOrder: (
    accessToken: string,
    packageId: string,
    urls?: { return_url?: string; cancel_url?: string }
  ) =>
    request<{ order: { id: string; provider_order_id: string; approval_url: string; status: string; amount: number; currency: string } }>(
      '/api/mobile/payments/paypal/orders',
      {
        method: 'POST',
        body: JSON.stringify({
          package_id: packageId,
          ...(urls || {})
        })
      },
      accessToken
    ),

  capturePayPalOrder: (accessToken: string, providerOrderId: string) =>
    request<{ order: PurchaseItem; voucher: { voucher_code: string } }>(
      `/api/mobile/payments/paypal/orders/${providerOrderId}/capture`,
      { method: 'POST' },
      accessToken
    ),

  provisionVpnProfile: (accessToken: string, orderId: string) =>
    request<{ profile: { hotspot_peer_id: number; ip_cidr: string; config_content: string; wireguard_deeplink: string } }>(
      `/api/mobile/purchases/${orderId}/vpn-profile`,
      { method: 'POST' },
      accessToken
    ),

  activatePurchase: (accessToken: string, orderId: string) =>
    request<{ order: PurchaseItem; voucher: { voucher_code: string }; session: UsageSession }>(
      `/api/mobile/purchases/${orderId}/activate`,
      { method: 'POST' },
      accessToken
    ),

  getUsage: (accessToken: string, orderId: string) =>
    request<{ session: UsageSession }>(
      `/api/mobile/purchases/${orderId}/usage`,
      { method: 'GET' },
      accessToken
    )
};

export { ApiError, API_URL };

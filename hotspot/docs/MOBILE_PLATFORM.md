# Mobile Platform Integration

This document describes the new mobile backend that sits beside the existing hotspot system.

## Services

- `hotspot backend`
  - existing system
  - source of truth for plans, vouchers, WireGuard peers, sessions, and live usage
- `mobile-platform backend`
  - new service for React Native
  - owns mobile user registration, device registry, PayPal orders, purchase lifecycle, and app-facing APIs
  - lives as a separate project at `/Volumes/SSD/Projects/projects/hostpot/mobile-platform-backend`

## Service-to-service bridge

The hotspot backend now exposes internal routes behind `HOTSPOT_INTERNAL_API_SECRET`:

- `GET /api/internal/mobile/plans`
- `POST /api/internal/mobile/vouchers`
- `POST /api/internal/mobile/wg-peers`
- `POST /api/internal/mobile/activate-session`
- `GET /api/internal/mobile/session`

The mobile backend uses these routes to provision vouchers, generate WireGuard configs, activate access, and read usage.

## Mobile app flow

1. `POST /api/mobile/auth/register`
2. `GET /api/mobile/catalog/packages`
3. `POST /api/mobile/payments/paypal/orders`
4. `POST /api/mobile/payments/paypal/orders/:providerOrderId/capture`
5. `POST /api/mobile/purchases/:orderId/vpn-profile`
6. React Native opens the returned `wireguard://import?...` deep link
7. `POST /api/mobile/purchases/:orderId/activate`
8. `GET /api/mobile/purchases/:orderId/usage`

## Admin visibility

The existing hotspot admin backend now proxies mobile platform admin data:

- `GET /api/admin/mobile/overview`
- `GET /api/admin/mobile/users`
- `GET /api/admin/mobile/devices`
- `GET /api/admin/mobile/orders`

The React admin UI exposes this under `Admin -> Mobile App`.

## Local development

Run the mobile backend separately from its own project:

```bash
cd /Volumes/SSD/Projects/projects/hostpot/mobile-platform-backend
npm run dev
```

## Required environment

Hotspot backend:

- `HOTSPOT_INTERNAL_API_SECRET`
- `MOBILE_PLATFORM_API_URL`
- `MOBILE_PLATFORM_API_SECRET`

Mobile backend:

- `MOBILE_JWT_SECRET`
- `MOBILE_REFRESH_SECRET`
- `MOBILE_ADMIN_SECRET`
- `HOTSPOT_INTERNAL_API_URL`
- `HOTSPOT_INTERNAL_API_SECRET`
- PayPal credentials and webhook settings

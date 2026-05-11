# Mobile Platform Backend

This service is the standalone mobile-facing backend for the React Native app.

It owns:

- user and device registration
- package catalog for the app
- PayPal order creation and capture
- voucher provisioning through the hotspot internal bridge
- WireGuard profile provisioning for each device
- activation and live usage lookup for purchased internet access

## Main API groups

- `POST /api/mobile/auth/register`
- `POST /api/mobile/auth/refresh`
- `GET /api/mobile/catalog/packages`
- `POST /api/mobile/payments/paypal/orders`
- `POST /api/mobile/payments/paypal/orders/:providerOrderId/capture`
- `POST /api/mobile/purchases/:orderId/vpn-profile`
- `POST /api/mobile/purchases/:orderId/activate`
- `GET /api/mobile/purchases/:orderId/usage`

## Environment

Copy `.env.example` and set:

- mobile JWT secrets
- mobile admin secret
- hotspot internal bridge URL and secret
- PayPal credentials and webhook id

## Notes

- This service uses its own SQLite database for now so it can run immediately next to the current hotspot deployment.
- The hotspot system remains the source of truth for plans, vouchers, WireGuard peers, and active sessions.
- The React Native app should call this service, not the hotspot admin endpoints.
- Expected project path: `/Volumes/SSD/Projects/projects/hostpot/mobile-platform-backend`

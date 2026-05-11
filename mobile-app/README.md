# Sateva Mobile App

This is the separate React Native mobile app for the hotspot platform.

Project path:

- `/Volumes/SSD/Projects/projects/hostpot/mobile-app`

Framework:

- Expo React Native

Main user flow:

1. User registers device and consents manually in the app
2. App sends registration, device info, and optional location to the mobile backend
3. User browses packages
4. User opens PayPal approval flow
5. App captures the order
6. App requests a WireGuard profile from the mobile backend
7. App opens WireGuard using a deep link
8. App activates the purchase and shows live usage

## Environment

Set the mobile backend URL before running:

```bash
export EXPO_PUBLIC_MOBILE_API_URL=http://YOUR_MOBILE_BACKEND_HOST:3010
```

## Commands

```bash
npm install
npm run start
```

## Notes

- The app uses Expo `SecureStore` for session storage.
- WireGuard import is opened with a deep link, so WireGuard must be installed on the device.
- The PayPal step is implemented as an approval browser flow followed by an explicit capture action in-app.

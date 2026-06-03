# Sateva Mobile Flutter

Flutter replacement for the React Native mobile app. This app is isolated in `sateva_flutter_app` and uses the existing mobile backend API without changing backend or hotspot code.

## Run

Use the reachable mobile backend URL for your device:

```sh
flutter pub get
flutter run --dart-define=MOBILE_API_URL=http://YOUR_MAC_OR_SERVER_IP:3010
```

For a real iPhone, do not use `localhost`; the phone needs the Mac/server LAN IP or the production mobile backend URL.

## Implemented

- Registration and login against `/api/mobile/auth/*`
- Secure session storage
- Package listing and PayPal order creation/capture
- PayPal return deep link: `satevaflutter://payments/paypal/return`
- Purchase list, VPN profile provisioning, internet activation, and usage refresh
- Android in-app WireGuard using `com.wireguard.android:tunnel`
- iOS WireGuard channel using `NETunnelProviderManager`
- Sateva logo inside the app, native splash, and launcher icons
- Multi-language app structure with all screens reading localized keys

## iOS WireGuard Xcode Setup

Apple requires a Packet Tunnel Network Extension target for in-app WireGuard. The Flutter Runner app and Swift channel are already added, and extension source files are in:

```text
ios/SatevaWireGuardTunnel/
```

In Xcode:

1. Open `ios/Runner.xcworkspace`.
2. Select the `Runner` target and verify bundle id `com.sateva.mobile`.
3. Add Signing & Capabilities:
   - Network Extensions: Packet Tunnel
   - App Groups: `group.com.sateva.mobile.wireguard`
4. Add a new target:
   - File > New > Target > Network Extension
   - Type: Packet Tunnel Provider
   - Product Name: `SatevaWireGuardTunnel`
   - Bundle Identifier: `com.sateva.mobile.tunnel`
5. Add these files to the extension target:
   - `ios/SatevaWireGuardTunnel/PacketTunnelProvider.swift`
   - `ios/SatevaWireGuardTunnel/String+ArrayConversion.swift`
   - `ios/SatevaWireGuardTunnel/TunnelConfiguration+WgQuickConfig.swift`
   - `ios/SatevaWireGuardTunnel/Info.plist`
   - `ios/SatevaWireGuardTunnel/SatevaWireGuardTunnel.entitlements`
6. Add Swift Package dependency to the extension target:
   - `https://github.com/WireGuard/wireguard-apple`
   - Use tag `1.0.15-26`
   - Link `WireGuardKit` to the extension target
7. Build and run on a real iPhone. The first connect attempt will show iOS' VPN permission dialog.

## Checks Run

```sh
/Users/mustafayahya/Development/flutter/bin/cache/dart-sdk/bin/dart analyze
flutter test
flutter build apk --debug --dart-define=MOBILE_API_URL=http://localhost:3010
flutter build ios --debug --no-codesign --dart-define=MOBILE_API_URL=http://localhost:3010
```

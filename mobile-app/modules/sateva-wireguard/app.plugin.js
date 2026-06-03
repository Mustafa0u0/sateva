const { withEntitlementsPlist, withPodfileProperties } = require('@expo/config-plugins');

/**
 * Expo config plugin for sateva-wireguard.
 *
 * iOS:
 *  - Adds the packet-tunnel-provider network extension entitlement
 *  - Adds the shared App Group entitlement
 *  - Adds a Podfile property that triggers WireGuardKit inclusion
 *
 * Android:
 *  - The module's own AndroidManifest.xml is auto-merged by Gradle.
 *    No extra plugin work needed on Android.
 *
 * IMPORTANT — one manual step in Xcode after `expo prebuild`:
 *  1. Open ios/<AppName>.xcworkspace
 *  2. File → New → Target → Network Extension → Packet Tunnel Provider
 *  3. Product Name: "SatevaWireGuardTunnel"
 *  4. Bundle Identifier: com.sateva.mobile.tunnel
 *  5. Add PacketTunnelProvider.swift from modules/sateva-wireguard/ios/ to the new target
 *  6. Add WireGuardKit via Swift Package Manager to the extension target:
 *     https://github.com/WireGuard/wireguard-apple  tag 1.0.15-26
 *  7. In extension target → Signing & Capabilities → add "Network Extensions" entitlement
 *  8. In BOTH targets add App Groups → group.com.sateva.mobile.wireguard
 */
const withSatevaWireGuard = (config) => {
  // ── iOS entitlements ──────────────────────────────────────────────────────
  config = withEntitlementsPlist(config, (mod) => {
    // Allow the main app to manage a packet-tunnel provider
    mod.modResults['com.apple.developer.networking.networkextension'] = [
      'packet-tunnel-provider'
    ];
    // Shared App Group so the extension and main app can share UserDefaults / Keychain
    const groups = (mod.modResults['com.apple.security.application-groups'] || []);
    if (!groups.includes('group.com.sateva.mobile.wireguard')) {
      groups.push('group.com.sateva.mobile.wireguard');
    }
    mod.modResults['com.apple.security.application-groups'] = groups;
    return mod;
  });

  // ── Podfile properties (WireGuardKit via CocoaPods source) ────────────────
  config = withPodfileProperties(config, (mod) => {
    mod.modResults['ios.WireGuardKit'] = 'true';
    return mod;
  });

  return config;
};

module.exports = withSatevaWireGuard;

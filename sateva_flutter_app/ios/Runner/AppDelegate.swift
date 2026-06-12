import Flutter
import NetworkExtension
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate {
  private let channelName = "com.sateva.mobile/wireguard"
  private let tunnelBundleId = "com.sateva.mobile.tunnel"

  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    if let controller = window?.rootViewController as? FlutterViewController {
      // MDM channel. Managed Sateva broadcast devices are Android, so on iOS
      // isManagedDevice is always false — the hidden Device Status screen is
      // never reachable and the normal app experience is unchanged.
      let mdmChannel = FlutterMethodChannel(name: "com.sateva.mobile/mdm", binaryMessenger: controller.binaryMessenger)
      mdmChannel.setMethodCallHandler { call, result in
        switch call.method {
        case "isManagedDevice":
          result(false)
        case "getDeviceStatus":
          result([String: Any]())
        case "restartWifi", "restartVpn":
          result(nil)
        default:
          result(FlutterMethodNotImplemented)
        }
      }

      let channel = FlutterMethodChannel(name: channelName, binaryMessenger: controller.binaryMessenger)
      channel.setMethodCallHandler { [weak self] call, result in
        guard let self else { return }
        switch call.method {
        case "configure":
          guard
            let args = call.arguments as? [String: Any],
            let config = args["config"] as? String,
            !config.isEmpty
          else {
            result(FlutterError(code: "CONFIG_ERROR", message: "WireGuard config is empty", details: nil))
            return
          }
          Task { await self.configure(config: config, result: result) }
        case "connect":
          Task { await self.startTunnel(result: result) }
        case "disconnect":
          Task { await self.stopTunnel(result: result) }
        case "getState":
          Task { await self.getState(result: result) }
        case "requestVpnPermission":
          Task { await self.requestVpnPermission(result: result) }
        default:
          result(FlutterMethodNotImplemented)
        }
      }
    }
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  @MainActor
  private func configure(config: String, result: @escaping FlutterResult) async {
    do {
      let managers = try await NETunnelProviderManager.loadAllFromPreferences()
      let manager = managers.first ?? NETunnelProviderManager()
      let proto = NETunnelProviderProtocol()
      proto.providerBundleIdentifier = tunnelBundleId
      proto.serverAddress = endpoint(from: config)
      proto.providerConfiguration = ["WireGuardConfig": config]
      manager.protocolConfiguration = proto
      manager.localizedDescription = "Sateva VPN"
      manager.isEnabled = true
      try await manager.saveToPreferences()
      try await manager.loadFromPreferences()
      result(nil)
    } catch {
      result(FlutterError(code: "CONFIG_ERROR", message: error.localizedDescription, details: nil))
    }
  }

  @MainActor
  private func startTunnel(result: @escaping FlutterResult) async {
    do {
      guard let manager = (try await NETunnelProviderManager.loadAllFromPreferences()).first else {
        result(FlutterError(code: "NOT_CONFIGURED", message: "Configure WireGuard before connecting", details: nil))
        return
      }
      try manager.connection.startVPNTunnel()
      result(nil)
    } catch {
      result(FlutterError(code: "CONNECT_ERROR", message: error.localizedDescription, details: nil))
    }
  }

  @MainActor
  private func stopTunnel(result: @escaping FlutterResult) async {
    do {
      let managers = try await NETunnelProviderManager.loadAllFromPreferences()
      managers.first?.connection.stopVPNTunnel()
      result(nil)
    } catch {
      result(FlutterError(code: "DISCONNECT_ERROR", message: error.localizedDescription, details: nil))
    }
  }

  @MainActor
  private func getState(result: @escaping FlutterResult) async {
    guard let managers = try? await NETunnelProviderManager.loadAllFromPreferences(),
          let manager = managers.first else {
      result("disconnected")
      return
    }
    switch manager.connection.status {
    case .connected:
      result("connected")
    case .connecting, .reasserting:
      result("connecting")
    case .disconnecting:
      result("disconnecting")
    case .invalid:
      result("error")
    default:
      result("disconnected")
    }
  }

  @MainActor
  private func requestVpnPermission(result: @escaping FlutterResult) async {
    do {
      let managers = try await NETunnelProviderManager.loadAllFromPreferences()
      if managers.first != nil {
        result(true)
        return
      }
      
      let manager = NETunnelProviderManager()
      let proto = NETunnelProviderProtocol()
      proto.providerBundleIdentifier = tunnelBundleId
      proto.serverAddress = "dummy.sateva.vpn"
      proto.providerConfiguration = ["WireGuardConfig": "dummy"]
      manager.protocolConfiguration = proto
      manager.localizedDescription = "Sateva VPN"
      manager.isEnabled = true
      
      try await manager.saveToPreferences()
      try await manager.loadFromPreferences()
      result(true)
    } catch {
      print("VPN permission request failed: \(error)")
      result(false)
    }
  }

  private func endpoint(from config: String) -> String {
    for line in config.components(separatedBy: .newlines) {
      let parts = line.split(separator: "=", maxSplits: 1).map { $0.trimmingCharacters(in: .whitespaces) }
      if parts.count == 2 && parts[0].lowercased() == "endpoint" {
        return parts[1]
      }
    }
    return "sateva.vpn"
  }
}

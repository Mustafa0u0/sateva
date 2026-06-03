import ExpoModulesCore
import NetworkExtension

// Bundle ID of the PacketTunnel extension target created in Xcode
private let tunnelBundleId = "com.sateva.mobile.tunnel"
private let vpnDescription = "Sateva VPN"

public class SatevaWireGuardModule: Module {

  public func definition() -> ModuleDefinition {
    Name("SatevaWireGuard")

    AsyncFunction("configure") { (configContent: String, promise: Promise) in
      Task { @MainActor in
        do {
          try await SatevaWireGuardModule.configure(configContent: configContent)
          promise.resolve(nil)
        } catch {
          promise.reject("CONFIG_ERROR", error.localizedDescription)
        }
      }
    }

    AsyncFunction("connect") { (promise: Promise) in
      Task { @MainActor in
        do {
          try await SatevaWireGuardModule.startTunnel()
          promise.resolve(nil)
        } catch {
          promise.reject("CONNECT_ERROR", error.localizedDescription)
        }
      }
    }

    AsyncFunction("disconnect") { (promise: Promise) in
      Task { @MainActor in
        do {
          try await SatevaWireGuardModule.stopTunnel()
          promise.resolve(nil)
        } catch {
          promise.reject("DISCONNECT_ERROR", error.localizedDescription)
        }
      }
    }

    AsyncFunction("getState") { (promise: Promise) in
      Task { @MainActor in
        let state = await SatevaWireGuardModule.tunnelState()
        promise.resolve(state)
      }
    }
  }

  // MARK: - Private helpers

  @MainActor
  static func configure(configContent: String) async throws {
    let managers = try await NETunnelProviderManager.loadAllFromPreferences()
    let manager = managers.first ?? NETunnelProviderManager()

    let proto = NETunnelProviderProtocol()
    proto.providerBundleIdentifier = tunnelBundleId
    proto.serverAddress = extractEndpoint(from: configContent)
    // The PacketTunnelProvider reads this key on startup
    proto.providerConfiguration = ["WireGuardConfig": configContent]

    manager.protocolConfiguration = proto
    manager.localizedDescription = vpnDescription
    manager.isEnabled = true

    try await manager.saveToPreferences()
    // Re-load so the manager reflects the saved state
    try await manager.loadFromPreferences()
  }

  @MainActor
  static func startTunnel() async throws {
    let managers = try await NETunnelProviderManager.loadAllFromPreferences()
    guard let manager = managers.first else {
      throw WireGuardError.notConfigured
    }
    try manager.connection.startVPNTunnel()
  }

  @MainActor
  static func stopTunnel() async throws {
    let managers = try await NETunnelProviderManager.loadAllFromPreferences()
    managers.first?.connection.stopVPNTunnel()
  }

  @MainActor
  static func tunnelState() async -> String {
    guard let managers = try? await NETunnelProviderManager.loadAllFromPreferences(),
          let manager = managers.first else {
      return "disconnected"
    }
    switch manager.connection.status {
    case .disconnected:   return "disconnected"
    case .connecting:     return "connecting"
    case .connected:      return "connected"
    case .disconnecting:  return "disconnecting"
    case .invalid:        return "error"
    case .reasserting:    return "connecting"
    @unknown default:     return "disconnected"
    }
  }

  /// Pull "Endpoint = host:port" from a wg-quick config block
  private static func extractEndpoint(from config: String) -> String {
    for line in config.components(separatedBy: "\n") {
      let parts = line.trimmingCharacters(in: .whitespaces)
        .components(separatedBy: "=")
        .map { $0.trimmingCharacters(in: .whitespaces) }
      if parts.first?.lowercased() == "endpoint", parts.count >= 2 {
        return parts[1...].joined(separator: "=")
      }
    }
    return "sateva.vpn"
  }
}

enum WireGuardError: LocalizedError {
  case notConfigured

  var errorDescription: String? {
    switch self {
    case .notConfigured:
      return "VPN not configured. Call configure() before connect()."
    }
  }
}

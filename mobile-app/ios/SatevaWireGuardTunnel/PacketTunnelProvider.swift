// This file belongs to the PacketTunnel EXTENSION target (com.sateva.mobile.tunnel),
// NOT the main app target. See setup instructions in app.plugin.js.

import NetworkExtension
import WireGuardKit
import os

class PacketTunnelProvider: NEPacketTunnelProvider {

  private var adapter: WireGuardAdapter?
  private let logger = Logger(subsystem: "com.sateva.mobile.tunnel", category: "tunnel")

  override func startTunnel(
    options: [String: NSObject]?,
    completionHandler: @escaping (Error?) -> Void
  ) {
    guard
      let proto = protocolConfiguration as? NETunnelProviderProtocol,
      let configContent = proto.providerConfiguration?["WireGuardConfig"] as? String
    else {
      logger.error("No WireGuard config found in providerConfiguration")
      completionHandler(TunnelError.missingConfig)
      return
    }

    guard let tunnelConfig = try? TunnelConfiguration(fromWgQuickConfig: configContent, called: "sateva") else {
      logger.error("Failed to parse WireGuard config")
      completionHandler(TunnelError.badConfig)
      return
    }

    let adapter = WireGuardAdapter(with: self) { [weak self] _, message in
      self?.logger.debug("\(message)")
    }

    adapter.start(tunnelConfiguration: tunnelConfig) { [weak self] error in
      if let error {
        self?.logger.error("WireGuardKit start error: \(error)")
        completionHandler(error)
        return
      }
      self?.logger.info("WireGuard tunnel started")
      completionHandler(nil)
    }

    self.adapter = adapter
  }

  override func stopTunnel(
    with reason: NEProviderStopReason,
    completionHandler: @escaping () -> Void
  ) {
    logger.info("Stopping tunnel, reason: \(reason.rawValue)")
    adapter?.stop { [weak self] error in
      if let error { self?.logger.error("Stop error: \(error)") }
      completionHandler()
    }
    adapter = nil
  }

  override func handleAppMessage(_ messageData: Data, completionHandler: ((Data?) -> Void)?) {
    completionHandler?(nil)
  }
}

enum TunnelError: Error {
  case missingConfig
  case badConfig
}

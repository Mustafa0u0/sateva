package com.sateva.wireguard

import android.content.Intent
import android.net.VpnService
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SatevaWireGuardModule : Module() {

  override fun definition() = ModuleDefinition {
    Name("SatevaWireGuard")

    /**
     * Store the WireGuard config content.
     * Does NOT start the VPN — call connect() for that.
     */
    AsyncFunction("configure") { configContent: String, promise: Promise ->
      WireGuardVpnService.pendingConfig = configContent
      promise.resolve(null)
    }

    /**
     * Start the VPN tunnel.
     * Will reject if the system VPN permission dialog hasn't been accepted yet.
     * On first run, Android shows a system dialog; the user must accept it.
     */
    AsyncFunction("connect") { promise: Promise ->
      val config = WireGuardVpnService.pendingConfig
      if (config == null) {
        promise.reject("CONFIG_ERROR", "Call configure() before connect()", null)
        return@AsyncFunction
      }

      // Check if VPN permission is already granted
      val permIntent = VpnService.prepare(appContext.reactContext)
      if (permIntent != null) {
        // The system requires the user to grant permission via a dialog.
        // The dialog is launched from the Activity, so we pass back a special error
        // that App.tsx can handle by calling Linking.openSettings() or relaunching.
        promise.reject(
          "PERMISSION_REQUIRED",
          "VPN permission needed. Open the app from the launcher to grant it.",
          null
        )
        return@AsyncFunction
      }

      val intent = Intent(appContext.reactContext, WireGuardVpnService::class.java).apply {
        action = WireGuardVpnService.ACTION_CONNECT
        putExtra(WireGuardVpnService.EXTRA_CONFIG, config)
      }
      appContext.reactContext?.startForegroundService(intent)
      promise.resolve(null)
    }

    /** Stop the VPN tunnel. */
    AsyncFunction("disconnect") { promise: Promise ->
      val intent = Intent(appContext.reactContext, WireGuardVpnService::class.java).apply {
        action = WireGuardVpnService.ACTION_DISCONNECT
      }
      appContext.reactContext?.startService(intent)
      promise.resolve(null)
    }

    /** Returns 'connected' | 'connecting' | 'disconnected' | 'disconnecting' | 'error' */
    AsyncFunction("getState") { promise: Promise ->
      val state = WireGuardVpnService.instance?.getCurrentState() ?: "disconnected"
      promise.resolve(state)
    }
  }
}

package com.sateva.wireguard

import android.content.Intent
import android.os.Binder
import android.os.IBinder
import android.util.Log
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import java.io.StringReader

class WireGuardVpnService : android.net.VpnService() {

  companion object {
    private const val TAG = "SatevaWireGuard"
    const val ACTION_CONNECT = "com.sateva.wireguard.CONNECT"
    const val ACTION_DISCONNECT = "com.sateva.wireguard.DISCONNECT"
    const val EXTRA_CONFIG = "wireguard_config"

    @Volatile var instance: WireGuardVpnService? = null
    @Volatile var pendingConfig: String? = null
  }

  private val binder = LocalBinder()
  private var backend: GoBackend? = null
  private var activeTunnel: SatevaTunnel? = null

  inner class LocalBinder : Binder() {
    fun getService(): WireGuardVpnService = this@WireGuardVpnService
  }

  override fun onCreate() {
    super.onCreate()
    instance = this
    backend = GoBackend(this)
    Log.d(TAG, "VPN service created")
  }

  override fun onDestroy() {
    super.onDestroy()
    instance = null
    Log.d(TAG, "VPN service destroyed")
  }

  override fun onBind(intent: Intent): IBinder = binder

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_CONNECT -> {
        val config = intent.getStringExtra(EXTRA_CONFIG) ?: run {
          Log.e(TAG, "No config in intent")
          stopSelf(); return START_NOT_STICKY
        }
        connectTunnel(config)
      }
      ACTION_DISCONNECT -> disconnectTunnel()
    }
    return START_NOT_STICKY
  }

  fun connectTunnel(configContent: String) {
    try {
      val config = Config.parse(StringReader(configContent))
      val tunnel = SatevaTunnel()
      backend?.setState(tunnel, Tunnel.State.UP, config)
      activeTunnel = tunnel
      pendingConfig = configContent
      Log.i(TAG, "Tunnel started, peer: ${config.peers.firstOrNull()?.endpoint?.orNull()}")
    } catch (e: Exception) {
      Log.e(TAG, "Failed to start tunnel: ${e.message}", e)
      stopSelf()
    }
  }

  fun disconnectTunnel() {
    try {
      activeTunnel?.let { backend?.setState(it, Tunnel.State.DOWN, null) }
      activeTunnel = null
      Log.i(TAG, "Tunnel stopped")
    } catch (e: Exception) {
      Log.e(TAG, "Failed to stop tunnel: ${e.message}", e)
    } finally {
      stopSelf()
    }
  }

  fun getCurrentState(): String {
    val tunnel = activeTunnel ?: return "disconnected"
    return try {
      when (backend?.getState(tunnel)) {
        Tunnel.State.UP     -> "connected"
        Tunnel.State.DOWN   -> "disconnected"
        Tunnel.State.TOGGLE -> "connecting"
        else                -> "disconnected"
      }
    } catch (e: Exception) {
      "disconnected"
    }
  }
}

/** Simple Tunnel name holder — the GoBackend only needs the name. */
class SatevaTunnel : Tunnel {
  override fun getName(): String = "sateva"
  override fun onStateChange(newState: Tunnel.State) {
    Log.d("SatevaWireGuard", "Tunnel state → $newState")
  }
}

package com.sateva.mobile

import android.content.Intent
import android.os.Binder
import android.os.IBinder
import android.util.Log
import com.wireguard.android.backend.GoBackend
import com.wireguard.android.backend.Tunnel
import com.wireguard.config.Config
import java.io.StringReader

class WireGuardVpnService : android.net.VpnService() {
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
    }

    override fun onDestroy() {
        activeTunnel = null
        instance = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent): IBinder = binder

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_CONNECT -> intent.getStringExtra(EXTRA_CONFIG)?.let(::connectTunnel)
            ACTION_DISCONNECT -> disconnectTunnel()
        }
        return START_STICKY
    }

    private fun connectTunnel(configContent: String) {
        try {
            val config = Config.parse(StringReader(configContent).buffered())
            val tunnel = SatevaTunnel()
            backend?.setState(tunnel, Tunnel.State.UP, config)
            activeTunnel = tunnel
            pendingConfig = configContent
        } catch (error: Exception) {
            Log.e(TAG, "Failed to start WireGuard: ${error.message}", error)
            stopSelf()
        }
    }

    private fun disconnectTunnel() {
        try {
            activeTunnel?.let { backend?.setState(it, Tunnel.State.DOWN, null) }
            activeTunnel = null
        } catch (error: Exception) {
            Log.e(TAG, "Failed to stop WireGuard: ${error.message}", error)
        } finally {
            stopSelf()
        }
    }

    fun getCurrentState(): String {
        val tunnel = activeTunnel ?: return "disconnected"
        return try {
            when (backend?.getState(tunnel)) {
                Tunnel.State.UP -> "connected"
                Tunnel.State.TOGGLE -> "connecting"
                Tunnel.State.DOWN -> "disconnected"
                else -> "disconnected"
            }
        } catch (_: Exception) {
            "disconnected"
        }
    }

    companion object {
        private const val TAG = "SatevaWireGuard"
        const val ACTION_CONNECT = "com.sateva.mobile.CONNECT_WIREGUARD"
        const val ACTION_DISCONNECT = "com.sateva.mobile.DISCONNECT_WIREGUARD"
        const val EXTRA_CONFIG = "wireguard_config"

        @Volatile
        var instance: WireGuardVpnService? = null

        @Volatile
        var pendingConfig: String? = null
    }
}

class SatevaTunnel : Tunnel {
    override fun getName(): String = "sateva"
    override fun onStateChange(newState: Tunnel.State) {
        Log.d("SatevaWireGuard", "Tunnel state changed: $newState")
    }
}

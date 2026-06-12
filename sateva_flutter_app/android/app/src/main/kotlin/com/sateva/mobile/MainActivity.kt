package com.sateva.mobile

import android.app.Activity
import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.net.VpnService
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {
    private val channelName = "com.sateva.mobile/wireguard"
    private val mdmChannelName = "com.sateva.mobile/mdm"
    private var pendingConnectResult: MethodChannel.Result? = null
    private var isRequestOnly = false

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        // MDM channel. isManagedDevice is true only when this app is the device
        // owner (an enrolled Sateva broadcast device) or a managed marker is
        // present. On every end-customer phone it returns false, so the hidden
        // Device Status screen is unreachable and the app behaves normally.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, mdmChannelName).setMethodCallHandler { call, result ->
            when (call.method) {
                "isManagedDevice" -> result.success(isManagedDevice())
                "getDeviceStatus" -> result.success(emptyMap<String, Any>())
                "restartWifi", "restartVpn" -> result.success(null)
                else -> result.notImplemented()
            }
        }

        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, channelName).setMethodCallHandler { call, result ->
            when (call.method) {
                "configure" -> {
                    val config = call.argument<String>("config")
                    if (config.isNullOrBlank()) {
                        result.error("CONFIG_ERROR", "WireGuard config is empty", null)
                    } else {
                        WireGuardVpnService.pendingConfig = config
                        result.success(null)
                    }
                }
                "connect" -> connect(result)
                "disconnect" -> {
                    startService(Intent(this, WireGuardVpnService::class.java).apply {
                        action = WireGuardVpnService.ACTION_DISCONNECT
                    })
                    result.success(null)
                }
                "getState" -> result.success(WireGuardVpnService.instance?.getCurrentState() ?: "disconnected")
                "requestVpnPermission" -> {
                    val permissionIntent = VpnService.prepare(this)
                    if (permissionIntent != null) {
                        pendingConnectResult = result
                        isRequestOnly = true
                        startActivityForResult(permissionIntent, VPN_PERMISSION_REQUEST)
                    } else {
                        result.success(true)
                    }
                }
                else -> result.notImplemented()
            }
        }
    }

    private fun connect(result: MethodChannel.Result) {
        val config = WireGuardVpnService.pendingConfig
        if (config.isNullOrBlank()) {
            result.error("CONFIG_ERROR", "Configure WireGuard before connecting", null)
            return
        }

        val permissionIntent = VpnService.prepare(this)
        if (permissionIntent != null) {
            pendingConnectResult = result
            isRequestOnly = false
            startActivityForResult(permissionIntent, VPN_PERMISSION_REQUEST)
            return
        }

        startTunnel(config)
        result.success(null)
    }

    @Deprecated("Required by VpnService.prepare result flow")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != VPN_PERMISSION_REQUEST) return

        val result = pendingConnectResult
        pendingConnectResult = null
        val isReq = isRequestOnly
        isRequestOnly = false

        if (resultCode != Activity.RESULT_OK) {
            if (isReq) {
                result?.success(false)
            } else {
                result?.error("PERMISSION_DENIED", "VPN permission was not granted", null)
            }
            return
        }

        if (isReq) {
            result?.success(true)
            return
        }

        val config = WireGuardVpnService.pendingConfig
        if (config.isNullOrBlank()) {
            result?.error("CONFIG_ERROR", "WireGuard config is missing", null)
            return
        }
        startTunnel(config)
        result?.success(null)
    }

    private fun startTunnel(config: String) {
        startService(Intent(this, WireGuardVpnService::class.java).apply {
            action = WireGuardVpnService.ACTION_CONNECT
            putExtra(WireGuardVpnService.EXTRA_CONFIG, config)
        })
    }

    private fun isManagedDevice(): Boolean {
        return try {
            val dpm = getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
            dpm.isDeviceOwnerApp(packageName) || File("/data/local/tmp/sateva_managed").exists()
        } catch (e: Exception) {
            false
        }
    }

    companion object {
        private const val VPN_PERMISSION_REQUEST = 4182
    }
}

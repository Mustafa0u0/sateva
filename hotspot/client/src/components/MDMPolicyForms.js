import React from 'react';
import { Wifi, Shield, Signal, Package, ShieldCheck, Database, Clock, Activity, Settings } from 'lucide-react';

// Complete policy configuration forms for MDM
export const policyConfigs = {
  wifi: {
    title: 'WiFi Network Configuration',
    icon: Wifi,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Network SSID *</label>
          <input
            type="text"
            value={config.ssid || ''}
            onChange={(e) => setConfig({ ...config, ssid: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Enter WiFi network name"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input
            type="password"
            value={config.password || ''}
            onChange={(e) => setConfig({ ...config, password: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Leave empty for open network"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Security Type</label>
          <select
            value={config.security || 'WPA2'}
            onChange={(e) => setConfig({ ...config, security: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="Open">Open (No Security)</option>
            <option value="WEP">WEP</option>
            <option value="WPA">WPA</option>
            <option value="WPA2">WPA2 (Recommended)</option>
            <option value="WPA3">WPA3</option>
          </select>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="wifi-auto"
            checked={config.autoConnect || false}
            onChange={(e) => setConfig({ ...config, autoConnect: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="wifi-auto" className="ml-2 text-sm text-gray-700">
            Auto-connect when in range
          </label>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="wifi-hidden"
            checked={config.hidden || false}
            onChange={(e) => setConfig({ ...config, hidden: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="wifi-hidden" className="ml-2 text-sm text-gray-700">
            Hidden network (SSID not broadcast)
          </label>
        </div>
      </>
    )
  },

  vpn: {
    title: 'VPN Configuration',
    icon: Shield,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">VPN Type</label>
          <select
            value={config.type || 'WireGuard'}
            onChange={(e) => setConfig({ ...config, type: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="WireGuard">WireGuard</option>
            <option value="OpenVPN">OpenVPN</option>
            <option value="IKEv2">IKEv2/IPSec</option>
            <option value="L2TP">L2TP/IPSec</option>
            <option value="PPTP">PPTP (Not Recommended)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">VPN Server Address *</label>
          <input
            type="text"
            value={config.server || ''}
            onChange={(e) => setConfig({ ...config, server: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="vpn.example.com or IP address"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
          <input
            type="number"
            value={config.port || ''}
            onChange={(e) => setConfig({ ...config, port: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Default: 51820 for WireGuard"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
          <input
            type="text"
            value={config.username || ''}
            onChange={(e) => setConfig({ ...config, username: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="VPN username"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password/Private Key</label>
          <textarea
            value={config.credentials || ''}
            onChange={(e) => setConfig({ ...config, credentials: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            rows="3"
            placeholder="Password or private key"
          />
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="vpn-always"
            checked={config.alwaysOn || false}
            onChange={(e) => setConfig({ ...config, alwaysOn: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="vpn-always" className="ml-2 text-sm text-gray-700">
            Always-on VPN (reconnect automatically)
          </label>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="vpn-kill"
            checked={config.killSwitch || false}
            onChange={(e) => setConfig({ ...config, killSwitch: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="vpn-kill" className="ml-2 text-sm text-gray-700">
            Kill switch (block internet if VPN disconnects)
          </label>
        </div>
      </>
    )
  },

  hotspot: {
    title: 'Hotspot Configuration',
    icon: Signal,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Hotspot Name (SSID) *</label>
          <input
            type="text"
            value={config.ssid || ''}
            onChange={(e) => setConfig({ ...config, ssid: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="e.g., Sateva-Hotspot-001"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
          <input
            type="text"
            value={config.password || ''}
            onChange={(e) => setConfig({ ...config, password: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Minimum 8 characters"
            minLength="8"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Connections</label>
            <input
              type="number"
              value={config.maxConnections || 10}
              onChange={(e) => setConfig({ ...config, maxConnections: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min="1"
              max="50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Band</label>
            <select
              value={config.band || '2.4GHz'}
              onChange={(e) => setConfig({ ...config, band: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="2.4GHz">2.4 GHz</option>
              <option value="5GHz">5 GHz</option>
              <option value="Auto">Auto</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Security Type</label>
          <select
            value={config.security || 'WPA2'}
            onChange={(e) => setConfig({ ...config, security: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="Open">Open (Not Recommended)</option>
            <option value="WPA2">WPA2 PSK</option>
            <option value="WPA3">WPA3 SAE</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Channel</label>
          <input
            type="number"
            value={config.channel || ''}
            onChange={(e) => setConfig({ ...config, channel: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            placeholder="Auto (leave empty)"
            min="1"
            max="14"
          />
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="hotspot-hidden"
            checked={config.hidden || false}
            onChange={(e) => setConfig({ ...config, hidden: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="hotspot-hidden" className="ml-2 text-sm text-gray-700">
            Hide SSID (network won't be visible)
          </label>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="hotspot-auto"
            checked={config.autoEnable || false}
            onChange={(e) => setConfig({ ...config, autoEnable: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="hotspot-auto" className="ml-2 text-sm text-gray-700">
            Auto-enable on device startup
          </label>
        </div>
      </>
    )
  },

  apps: {
    title: 'Application Management',
    icon: Package,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Required Apps</label>
          <textarea
            value={config.requiredApps || ''}
            onChange={(e) => setConfig({ ...config, requiredApps: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            rows="3"
            placeholder="Package names (one per line)&#10;com.sateva.hotspot&#10;com.wireguard.android"
          />
          <p className="text-xs text-gray-500 mt-1">Apps that must be installed</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Apps</label>
          <textarea
            value={config.allowedApps || ''}
            onChange={(e) => setConfig({ ...config, allowedApps: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            rows="3"
            placeholder="Package names (one per line)"
          />
          <p className="text-xs text-gray-500 mt-1">Only these apps can be used (leave empty for all)</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Blocked Apps</label>
          <textarea
            value={config.blockedApps || ''}
            onChange={(e) => setConfig({ ...config, blockedApps: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            rows="3"
            placeholder="Package names to block (one per line)"
          />
          <p className="text-xs text-gray-500 mt-1">Apps that cannot be installed or run</p>
        </div>
        <div className="space-y-2">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="block-install"
              checked={config.blockInstall || false}
              onChange={(e) => setConfig({ ...config, blockInstall: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="block-install" className="ml-2 text-sm text-gray-700">
              Block installation from unknown sources
            </label>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="block-uninstall"
              checked={config.blockUninstall || false}
              onChange={(e) => setConfig({ ...config, blockUninstall: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="block-uninstall" className="ml-2 text-sm text-gray-700">
              Prevent uninstallation of managed apps
            </label>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="auto-update"
              checked={config.autoUpdate || false}
              onChange={(e) => setConfig({ ...config, autoUpdate: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="auto-update" className="ml-2 text-sm text-gray-700">
              Auto-update managed apps
            </label>
          </div>
        </div>
      </>
    )
  },

  security: {
    title: 'Security Settings',
    icon: ShieldCheck,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Password Requirements</label>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Minimum Length</label>
                <input
                  type="number"
                  value={config.minLength || 8}
                  onChange={(e) => setConfig({ ...config, minLength: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="4"
                  max="32"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">Max Attempts</label>
                <input
                  type="number"
                  value={config.maxAttempts || 5}
                  onChange={(e) => setConfig({ ...config, maxAttempts: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  min="3"
                  max="10"
                />
              </div>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="req-upper"
                checked={config.requireUppercase || false}
                onChange={(e) => setConfig({ ...config, requireUppercase: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="req-upper" className="ml-2 text-sm text-gray-700">
                Require uppercase letters
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="req-lower"
                checked={config.requireLowercase || false}
                onChange={(e) => setConfig({ ...config, requireLowercase: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="req-lower" className="ml-2 text-sm text-gray-700">
                Require lowercase letters
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="req-num"
                checked={config.requireNumbers || false}
                onChange={(e) => setConfig({ ...config, requireNumbers: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="req-num" className="ml-2 text-sm text-gray-700">
                Require numbers
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="req-special"
                checked={config.requireSymbols || false}
                onChange={(e) => setConfig({ ...config, requireSymbols: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="req-special" className="ml-2 text-sm text-gray-700">
                Require special characters
              </label>
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Screen Lock Timeout</label>
          <select
            value={config.lockTimeout || '5'}
            onChange={(e) => setConfig({ ...config, lockTimeout: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="1">1 minute</option>
            <option value="2">2 minutes</option>
            <option value="5">5 minutes</option>
            <option value="10">10 minutes</option>
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="never">Never</option>
          </select>
        </div>
        <div className="space-y-2">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="encrypt"
              checked={config.encryptStorage || false}
              onChange={(e) => setConfig({ ...config, encryptStorage: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="encrypt" className="ml-2 text-sm text-gray-700">
              Require device encryption
            </label>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="biometric"
              checked={config.allowBiometric || false}
              onChange={(e) => setConfig({ ...config, allowBiometric: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="biometric" className="ml-2 text-sm text-gray-700">
              Allow biometric unlock
            </label>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              id="wipe-failed"
              checked={config.wipeOnFailed || false}
              onChange={(e) => setConfig({ ...config, wipeOnFailed: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label htmlFor="wipe-failed" className="ml-2 text-sm text-gray-700">
              Factory reset after max failed attempts
            </label>
          </div>
        </div>
      </>
    )
  },

  quota: {
    title: 'Data Quotas & Limits',
    icon: Database,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Daily Data Limit</label>
          <div className="flex space-x-2">
            <input
              type="number"
              value={config.dailyLimit || ''}
              onChange={(e) => setConfig({ ...config, dailyLimit: parseInt(e.target.value) })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="0 for unlimited"
              min="0"
            />
            <select
              value={config.dailyUnit || 'GB'}
              onChange={(e) => setConfig({ ...config, dailyUnit: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="MB">MB</option>
              <option value="GB">GB</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Data Limit</label>
          <div className="flex space-x-2">
            <input
              type="number"
              value={config.monthlyLimit || ''}
              onChange={(e) => setConfig({ ...config, monthlyLimit: parseInt(e.target.value) })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="0 for unlimited"
              min="0"
            />
            <select
              value={config.monthlyUnit || 'GB'}
              onChange={(e) => setConfig({ ...config, monthlyUnit: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="GB">GB</option>
              <option value="TB">TB</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Per-User Limit</label>
          <div className="flex space-x-2">
            <input
              type="number"
              value={config.userLimit || ''}
              onChange={(e) => setConfig({ ...config, userLimit: parseInt(e.target.value) })}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="0 for unlimited"
              min="0"
            />
            <select
              value={config.userUnit || 'MB'}
              onChange={(e) => setConfig({ ...config, userUnit: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="MB">MB</option>
              <option value="GB">GB</option>
            </select>
          </div>
          <p className="text-xs text-gray-500 mt-1">Limit per connected user</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">When Limit Reached</label>
          <select
            value={config.action || 'throttle'}
            onChange={(e) => setConfig({ ...config, action: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="throttle">Throttle speed to 128 kbps</option>
            <option value="throttle256">Throttle speed to 256 kbps</option>
            <option value="throttle512">Throttle speed to 512 kbps</option>
            <option value="block">Block all data access</option>
            <option value="notify">Notify only (no action)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Warning Threshold</label>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              value={config.warningPercent || 80}
              onChange={(e) => setConfig({ ...config, warningPercent: parseInt(e.target.value) })}
              className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min="50"
              max="95"
            />
            <span className="text-sm text-gray-600">% - Send warning notification</span>
          </div>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="quota-rollover"
            checked={config.rollover || false}
            onChange={(e) => setConfig({ ...config, rollover: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="quota-rollover" className="ml-2 text-sm text-gray-700">
            Allow unused data to roll over to next period
          </label>
        </div>
      </>
    )
  },

  restrictions: {
    title: 'Usage Restrictions',
    icon: Clock,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Active Hours</label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Start Time</label>
              <input
                type="time"
                value={config.startTime || '06:00'}
                onChange={(e) => setConfig({ ...config, startTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">End Time</label>
              <input
                type="time"
                value={config.endTime || '22:00'}
                onChange={(e) => setConfig({ ...config, endTime: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Device can only be used during these hours</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Weekend Restrictions</label>
          <select
            value={config.weekendMode || 'same'}
            onChange={(e) => setConfig({ ...config, weekendMode: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="same">Same as weekdays</option>
            <option value="extended">Extended hours (2 hours more)</option>
            <option value="unrestricted">No restrictions</option>
            <option value="blocked">Blocked completely</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Maximum Session Duration</label>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              value={config.maxSession || ''}
              onChange={(e) => setConfig({ ...config, maxSession: parseInt(e.target.value) })}
              className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="0"
              min="0"
            />
            <span className="text-sm text-gray-600">hours (0 for unlimited)</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Break Between Sessions</label>
          <div className="flex items-center space-x-2">
            <input
              type="number"
              value={config.breakTime || 0}
              onChange={(e) => setConfig({ ...config, breakTime: parseInt(e.target.value) })}
              className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min="0"
            />
            <span className="text-sm text-gray-600">minutes required break</span>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Blocked Days</label>
          <div className="flex flex-wrap gap-2">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
              <label key={day} className="flex items-center">
                <input
                  type="checkbox"
                  checked={(config.blockedDays || []).includes(day)}
                  onChange={(e) => {
                    const days = config.blockedDays || [];
                    if (e.target.checked) {
                      setConfig({ ...config, blockedDays: [...days, day] });
                    } else {
                      setConfig({ ...config, blockedDays: days.filter(d => d !== day) });
                    }
                  }}
                  className="h-4 w-4 text-blue-600 rounded border-gray-300"
                />
                <span className="ml-1 text-sm">{day}</span>
              </label>
            ))}
          </div>
        </div>
      </>
    )
  },

  monitoring: {
    title: 'Monitoring Settings',
    icon: Activity,
    fields: (config, setConfig) => (
      <>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Reporting Frequency</label>
          <select
            value={config.reportInterval || '30'}
            onChange={(e) => setConfig({ ...config, reportInterval: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="5">Every 5 minutes</option>
            <option value="15">Every 15 minutes</option>
            <option value="30">Every 30 minutes</option>
            <option value="60">Every hour</option>
            <option value="360">Every 6 hours</option>
            <option value="1440">Daily</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Monitor These Metrics</label>
          <div className="space-y-2">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="mon-location"
                checked={config.trackLocation || false}
                onChange={(e) => setConfig({ ...config, trackLocation: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="mon-location" className="ml-2 text-sm text-gray-700">
                Device location
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="mon-apps"
                checked={config.trackApps || false}
                onChange={(e) => setConfig({ ...config, trackApps: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="mon-apps" className="ml-2 text-sm text-gray-700">
                App usage statistics
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="mon-data"
                checked={config.trackData || false}
                onChange={(e) => setConfig({ ...config, trackData: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="mon-data" className="ml-2 text-sm text-gray-700">
                Data usage per app
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="mon-web"
                checked={config.trackWeb || false}
                onChange={(e) => setConfig({ ...config, trackWeb: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="mon-web" className="ml-2 text-sm text-gray-700">
                Web browsing history
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="mon-calls"
                checked={config.trackCalls || false}
                onChange={(e) => setConfig({ ...config, trackCalls: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="mon-calls" className="ml-2 text-sm text-gray-700">
                Call and SMS logs
              </label>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="mon-battery"
                checked={config.trackBattery || false}
                onChange={(e) => setConfig({ ...config, trackBattery: e.target.checked })}
                className="h-4 w-4 text-blue-600 rounded border-gray-300"
              />
              <label htmlFor="mon-battery" className="ml-2 text-sm text-gray-700">
                Battery and performance
              </label>
            </div>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Alert Thresholds</label>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Low battery alert</span>
              <div className="flex items-center space-x-1">
                <input
                  type="number"
                  value={config.batteryAlert || 20}
                  onChange={(e) => setConfig({ ...config, batteryAlert: parseInt(e.target.value) })}
                  className="w-16 px-2 py-1 border border-gray-300 rounded"
                  min="5"
                  max="50"
                />
                <span className="text-sm">%</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">High CPU usage</span>
              <div className="flex items-center space-x-1">
                <input
                  type="number"
                  value={config.cpuAlert || 80}
                  onChange={(e) => setConfig({ ...config, cpuAlert: parseInt(e.target.value) })}
                  className="w-16 px-2 py-1 border border-gray-300 rounded"
                  min="50"
                  max="100"
                />
                <span className="text-sm">%</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            id="mon-realtime"
            checked={config.realtimeAlerts || false}
            onChange={(e) => setConfig({ ...config, realtimeAlerts: e.target.checked })}
            className="h-4 w-4 text-blue-600 rounded border-gray-300"
          />
          <label htmlFor="mon-realtime" className="ml-2 text-sm text-gray-700">
            Send real-time alerts for critical events
          </label>
        </div>
      </>
    )
  }
};

export default policyConfigs;
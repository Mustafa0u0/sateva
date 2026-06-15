const { requestMdm } = require('../utils/mdmPlatformClient');

// Each handler proxies to the MDM core on the mobile-platform-backend and
// forwards the upstream status + body verbatim. A transport failure (3010 down)
// surfaces as 502 rather than crashing the admin server.
const proxy = (method, buildPath) => async (req, res) => {
  try {
    const { status, data } = await requestMdm(method, buildPath(req), req.body);
    res.status(status).json(data);
  } catch (error) {
    console.error('MDM bridge error:', error);
    res.status(502).json({ error: 'Mobile platform unreachable' });
  }
};

// Surface the feature flag to the React portal so it can conditionally render
// the MDM menu. Never proxies — reads the hotspot-side flag directly.
const getFeatures = (req, res) => {
  res.json({ mdm_enabled: process.env.MDM_ENABLED === 'true' });
};

// MDM status endpoint (returns enabled/disabled status)
const getMdmStatus = (req, res) => {
  res.json({ 
    enabled: process.env.MDM_ENABLED === 'true',
    message: process.env.MDM_ENABLED === 'true' 
      ? 'MDM features are enabled' 
      : 'MDM features are disabled'
  });
};

// Send command to device
const sendDeviceCommand = async (req, res) => {
  if (process.env.MDM_ENABLED !== 'true') {
    return res.status(503).json({ error: 'MDM features are disabled' });
  }
  
  const { command } = req.body;
  const deviceId = req.params.id;
  
  // Validate command
  const validCommands = ['reboot', 'lock', 'unlock', 'wipe', 'sync', 'disable_network', 'enable_network', 'reset_password'];
  if (!validCommands.includes(command)) {
    return res.status(400).json({ error: 'Invalid command' });
  }
  
  try {
    const { status, data } = await requestMdm('POST', `/devices/${encodeURIComponent(deviceId)}/command`, { command });
    res.status(status).json(data);
  } catch (error) {
    console.error('MDM command error:', error);
    res.status(502).json({ error: 'Failed to send command to device' });
  }
};

module.exports = {
  getFeatures,
  getMdmStatus,
  sendDeviceCommand,
  // Devices
  listDevices: proxy('GET', () => '/devices'),
  createDevice: proxy('POST', () => '/devices'),
  getDevice: proxy('GET', (req) => `/devices/${encodeURIComponent(req.params.id)}`),
  retireDevice: proxy('DELETE', (req) => `/devices/${encodeURIComponent(req.params.id)}`),
  // Enrollment
  enrollDevice: proxy('POST', (req) => `/devices/${encodeURIComponent(req.params.id)}/enroll`),
  getEnrollment: proxy('GET', (req) => `/devices/${encodeURIComponent(req.params.id)}/enrollment`),
  // Status
  getStatus: proxy('GET', (req) => `/devices/${encodeURIComponent(req.params.id)}/status`),
  // Policies
  createWifiPolicy: proxy('POST', () => '/policies/wifi'),
  createVpnPolicy: proxy('POST', () => '/policies/vpn'),
  createHotspotPolicy: proxy('POST', () => '/policies/hotspot'),
  createBrandingPolicy: proxy('POST', () => '/policies/branding'),
  createQuotaPolicy: proxy('POST', () => '/policies/quota'),
  createSecurityPolicy: proxy('POST', () => '/policies/security'),
  createAppsPolicy: proxy('POST', () => '/policies/apps'),
  listPolicies: proxy('GET', (req) => `/policies/${encodeURIComponent(req.params.deviceId)}`),
  updatePolicy: proxy('PUT', (req) => `/policies/${encodeURIComponent(req.params.id)}`),
  pushPolicy: proxy('POST', (req) => `/policies/${encodeURIComponent(req.params.id)}/push`)
};

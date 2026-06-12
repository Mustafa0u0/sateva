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

module.exports = {
  getFeatures,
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
  listPolicies: proxy('GET', (req) => `/policies/${encodeURIComponent(req.params.deviceId)}`),
  updatePolicy: proxy('PUT', (req) => `/policies/${encodeURIComponent(req.params.id)}`),
  pushPolicy: proxy('POST', (req) => `/policies/${encodeURIComponent(req.params.id)}/push`)
};

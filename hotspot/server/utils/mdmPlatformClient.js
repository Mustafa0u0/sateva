const http = require('http');
const https = require('https');

// Thin bridge from the hotspot admin backend (:3001) to the MDM core that lives
// in the mobile-platform-backend (:3010). Mirrors mobilePlatformClient.js but
// supports any HTTP method + request body, and forwards the upstream status code
// transparently so the React portal sees the real 201/400/404/502 responses.
//
// Always resolves with { status, data } (even for non-2xx) so the controller can
// forward verbatim; it only rejects on a transport-level failure.
const requestMdm = (method, path, body) =>
  new Promise((resolve, reject) => {
    if (process.env.MDM_ENABLED !== 'true') {
      resolve({ status: 503, data: { error: 'MDM not enabled' } });
      return;
    }

    const baseUrl = process.env.MOBILE_PLATFORM_API_URL;
    const adminSecret = process.env.MOBILE_PLATFORM_API_SECRET;
    if (!baseUrl || !adminSecret) {
      resolve({ status: 503, data: { error: 'Mobile platform admin bridge is not configured' } });
      return;
    }

    const url = new URL(`${baseUrl}/api/mobile/admin/mdm${path}`);
    const client = url.protocol === 'https:' ? https : http;
    const payload = body ? JSON.stringify(body) : null;

    const req = client.request(
      url,
      {
        method,
        headers: {
          Accept: 'application/json',
          'x-admin-secret': adminSecret,
          ...(payload
            ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
            : {})
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          let parsed;
          try {
            parsed = data ? JSON.parse(data) : {};
          } catch (parseError) {
            parsed = { error: 'Invalid response from mobile platform' };
          }
          resolve({ status: res.statusCode, data: parsed });
        });
      }
    );

    req.on('error', reject);
    if (payload) {
      req.write(payload);
    }
    req.end();
  });

module.exports = {
  requestMdm
};

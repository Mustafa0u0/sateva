const http = require('http');
const https = require('https');

const requestMobilePlatform = (path) =>
  new Promise((resolve, reject) => {
    const baseUrl = process.env.MOBILE_PLATFORM_API_URL;
    const adminSecret = process.env.MOBILE_PLATFORM_API_SECRET;

    if (!baseUrl || !adminSecret) {
      const error = new Error('Mobile platform admin bridge is not configured');
      error.status = 503;
      reject(error);
      return;
    }

    const url = new URL(`${baseUrl}${path}`);
    const client = url.protocol === 'https:' ? https : http;

    const req = client.request(
      url,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'x-admin-secret': adminSecret
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          const parsed = data ? JSON.parse(data) : {};
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
            return;
          }

          const error = new Error(parsed.error || `Mobile platform request failed with status ${res.statusCode}`);
          error.status = res.statusCode;
          reject(error);
        });
      }
    );

    req.on('error', reject);
    req.end();
  });

module.exports = {
  getOverview: () => requestMobilePlatform('/api/mobile/admin/overview'),
  getUsers: () => requestMobilePlatform('/api/mobile/admin/users'),
  getDevices: () => requestMobilePlatform('/api/mobile/admin/devices'),
  getOrders: () => requestMobilePlatform('/api/mobile/admin/orders')
};

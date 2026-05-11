const http = require('http');
const https = require('https');

const requestJson = (method, rawUrl, { headers = {}, body } = {}) =>
  new Promise((resolve, reject) => {
    const url = new URL(rawUrl);
    const client = url.protocol === 'https:' ? https : http;
    const payload = body ? JSON.stringify(body) : null;

    const req = client.request(
      url,
      {
        method,
        headers: {
          Accept: 'application/json',
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
          ...headers
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          const contentType = res.headers['content-type'] || '';
          const parsed = contentType.includes('application/json') && data ? JSON.parse(data) : data;

          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ status: res.statusCode, headers: res.headers, data: parsed });
            return;
          }

          const error = new Error(
            typeof parsed === 'object' && parsed?.error
              ? parsed.error
              : `Request failed with status ${res.statusCode}`
          );
          error.status = res.statusCode;
          error.body = parsed;
          reject(error);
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
  requestJson
};

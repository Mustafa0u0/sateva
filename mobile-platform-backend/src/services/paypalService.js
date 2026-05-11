const { paypal } = require('../config');
const { requestJson } = require('../utils/httpClient');

const getBaseUrl = () =>
  paypal.env === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';

const ensureConfig = () => {
  if (!paypal.clientId || !paypal.clientSecret) {
    throw new Error('PayPal credentials are not configured');
  }
};

const getAccessToken = async () => {
  ensureConfig();
  const credentials = Buffer.from(`${paypal.clientId}:${paypal.clientSecret}`).toString('base64');
  const response = await requestJson('POST', `${getBaseUrl()}/v1/oauth2/token`, {
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: null
  }).catch(async () => {
    const url = new URL(`${getBaseUrl()}/v1/oauth2/token`);
    const https = require('https');
    return new Promise((resolve, reject) => {
      const req = https.request(
        url,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength('grant_type=client_credentials')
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
              resolve({ data: parsed });
              return;
            }
            const error = new Error(parsed.error_description || 'Failed to get PayPal access token');
            error.status = res.statusCode;
            reject(error);
          });
        }
      );
      req.on('error', reject);
      req.write('grant_type=client_credentials');
      req.end();
    });
  });
  return response.data.access_token;
};

const createOrder = async ({ orderId, amount, currency, packageName, returnUrl, cancelUrl }) => {
  const accessToken = await getAccessToken();
  const experienceContext = {
    brand_name: 'Sateva Mobile',
    user_action: 'PAY_NOW',
    shipping_preference: 'NO_SHIPPING',
    return_url: returnUrl || paypal.returnUrl,
    cancel_url: cancelUrl || paypal.cancelUrl
  };

  const response = await requestJson('POST', `${getBaseUrl()}/v2/checkout/orders`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'return=representation'
    },
    body: {
      intent: 'CAPTURE',
      purchase_units: [
        {
          reference_id: orderId,
          custom_id: orderId,
          description: packageName,
          amount: {
            currency_code: currency,
            value: amount.toFixed(2)
          }
        }
      ],
      payment_source: {
        paypal: {
          experience_context: experienceContext
        }
      }
    }
  });

  const approvalLink = (response.data.links || []).find(
    (link) => link.rel === 'payer-action' || link.rel === 'approve'
  );
  return {
    providerOrderId: response.data.id,
    providerStatus: response.data.status,
    approvalUrl: approvalLink?.href || null,
    raw: response.data
  };
};

const captureOrder = async (providerOrderId) => {
  const accessToken = await getAccessToken();
  const response = await requestJson('POST', `${getBaseUrl()}/v2/checkout/orders/${providerOrderId}/capture`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Prefer: 'return=representation'
    },
    body: {}
  });

  const capture = response.data.purchase_units?.[0]?.payments?.captures?.[0];
  return {
    providerOrderId: response.data.id,
    providerStatus: response.data.status,
    captureId: capture?.id || null,
    captureStatus: capture?.status || null,
    raw: response.data
  };
};

const verifyWebhook = async (headers, body) => {
  if (!paypal.webhookId) {
    return false;
  }

  const accessToken = await getAccessToken();
  const response = await requestJson('POST', `${getBaseUrl()}/v1/notifications/verify-webhook-signature`, {
    headers: {
      Authorization: `Bearer ${accessToken}`
    },
    body: {
      auth_algo: headers['paypal-auth-algo'],
      cert_url: headers['paypal-cert-url'],
      transmission_id: headers['paypal-transmission-id'],
      transmission_sig: headers['paypal-transmission-sig'],
      transmission_time: headers['paypal-transmission-time'],
      webhook_id: paypal.webhookId,
      webhook_event: body
    }
  });

  return response.data.verification_status === 'SUCCESS';
};

module.exports = {
  createOrder,
  captureOrder,
  verifyWebhook
};

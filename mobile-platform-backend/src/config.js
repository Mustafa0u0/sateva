const path = require('path');
require('dotenv').config({
  path: path.join(__dirname, '..', '.env')
});

const parseRefreshDays = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

module.exports = {
  port: parseInt(process.env.PORT, 10) || 3010,
  nodeEnv: process.env.NODE_ENV || 'development',
  dbPath: process.env.MOBILE_DB_PATH || './data/mobile-platform.db',
  jwtSecret: process.env.MOBILE_JWT_SECRET || 'mobile-access-secret',
  refreshSecret: process.env.MOBILE_REFRESH_SECRET || 'mobile-refresh-secret',
  accessTokenTtl: process.env.MOBILE_ACCESS_TOKEN_TTL || '15m',
  refreshTokenTtlDays: parseRefreshDays(process.env.MOBILE_REFRESH_TOKEN_TTL_DAYS, 30),
  mobileAdminSecret: process.env.MOBILE_ADMIN_SECRET || '',
  hotspot: {
    baseUrl: process.env.HOTSPOT_INTERNAL_API_URL || 'http://localhost:3001/api/internal',
    secret: process.env.HOTSPOT_INTERNAL_API_SECRET || ''
  },
  paypal: {
    env: process.env.PAYPAL_ENV || 'sandbox',
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    webhookId: process.env.PAYPAL_WEBHOOK_ID || '',
    returnUrl: process.env.PAYPAL_RETURN_URL || 'satevamobile://payments/paypal/return',
    cancelUrl: process.env.PAYPAL_CANCEL_URL || 'satevamobile://payments/paypal/cancel'
  }
};

const db = require('../db');
const { verifyAccessToken } = require('../utils/security');
const { mobileAdminSecret } = require('../config');

const requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = verifyAccessToken(token);
    const user = await db.get('SELECT * FROM users WHERE id = ? AND status = ?', [decoded.userId, 'active']);
    const device = await db.get('SELECT * FROM devices WHERE id = ?', [decoded.deviceId]);

    if (!user || !device || device.user_id !== user.id) {
      return res.status(401).json({ error: 'Invalid mobile session' });
    }

    req.auth = {
      user,
      device
    };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid access token' });
  }
};

const requireAdminSecret = (req, res, next) => {
  if (!mobileAdminSecret) {
    return res.status(503).json({ error: 'Mobile admin secret is not configured' });
  }

  const provided = req.headers['x-admin-secret'] || req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!provided || provided !== mobileAdminSecret) {
    return res.status(401).json({ error: 'Invalid admin credentials' });
  }

  next();
};

module.exports = {
  requireAuth,
  requireAdminSecret
};

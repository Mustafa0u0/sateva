const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const {
  jwtSecret,
  refreshSecret,
  accessTokenTtl,
  refreshTokenTtlDays
} = require('../config');

const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

const hashSecret = (value) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(value, salt, 64).toString('hex');
  return `${salt}:${derived}`;
};

const verifySecret = (value, storedHash) => {
  if (!storedHash || !value) {
    return false;
  }

  const [salt, derived] = storedHash.split(':');
  if (!salt || !derived) {
    return false;
  }

  const next = crypto.scryptSync(value, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(next, 'hex'), Buffer.from(derived, 'hex'));
};

const issueTokens = ({ userId, deviceId }) => {
  const accessToken = jwt.sign({ userId, deviceId, type: 'access' }, jwtSecret, {
    expiresIn: accessTokenTtl
  });
  const refreshId = uuid();
  const refreshToken = jwt.sign({ userId, deviceId, refreshId, type: 'refresh' }, refreshSecret, {
    expiresIn: `${refreshTokenTtlDays}d`
  });

  return {
    accessToken,
    refreshToken,
    refreshId,
    refreshTokenHash: hashToken(refreshToken),
    refreshExpiresAt: new Date(Date.now() + refreshTokenTtlDays * 24 * 60 * 60 * 1000).toISOString()
  };
};

const verifyAccessToken = (token) => jwt.verify(token, jwtSecret);
const verifyRefreshToken = (token) => jwt.verify(token, refreshSecret);

module.exports = {
  hashToken,
  hashSecret,
  verifySecret,
  issueTokens,
  verifyAccessToken,
  verifyRefreshToken
};

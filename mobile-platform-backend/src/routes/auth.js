const express = require('express');
const Joi = require('joi');
const { v4: uuid } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const {
  issueTokens,
  hashToken,
  hashSecret,
  verifySecret,
  verifyRefreshToken
} = require('../utils/security');
const { formatValidationError } = require('../utils/validation');

const router = express.Router();

const supportedLanguages = ['en', 'fr', 'es', 'de', 'it', 'pt', 'ar', 'nl', 'tr', 'sw', 'zh', 'hi'];

const deviceSchema = Joi.object({
  external_device_id: Joi.string().trim().min(4).max(191).required(),
  device_name: Joi.string().allow('', null).optional(),
  manufacturer: Joi.string().allow('', null).optional(),
  model: Joi.string().trim().min(1).required(),
  platform: Joi.string().trim().valid('ios', 'android').required(),
  os_version: Joi.string().trim().min(1).required(),
  app_version: Joi.string().allow('', null).optional(),
  push_token: Joi.string().allow('', null).optional()
}).required();

const locationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).optional(),
  longitude: Joi.number().min(-180).max(180).optional(),
  accuracy: Joi.number().min(0).optional(),
  city: Joi.string().allow('', null).optional(),
  region: Joi.string().allow('', null).optional(),
  country: Joi.string().allow('', null).optional(),
  label: Joi.string().allow('', null).optional()
}).allow(null).optional();

const registrationSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(120).required(),
  phone: Joi.string().trim().min(6).max(32).required(),
  email: Joi.string().email({ tlds: false }).required(),
  pin: Joi.string().trim().pattern(/^\d{4,6}$/).required(),
  preferred_language: Joi.string().valid(...supportedLanguages).default('en'),
  consents: Joi.object({
    terms_accepted: Joi.boolean().valid(true).required(),
    privacy_accepted: Joi.boolean().valid(true).required(),
    location_accepted: Joi.boolean().required()
  }).required(),
  device: deviceSchema,
  location: locationSchema
});

const loginSchema = Joi.object({
  phone: Joi.string().trim().min(6).max(32).required(),
  pin: Joi.string().trim().pattern(/^\d{4,6}$/).required(),
  device: deviceSchema,
  location: locationSchema
});

const profileSchema = Joi.object({
  full_name: Joi.string().trim().min(2).max(120).optional(),
  email: Joi.string().email({ tlds: false }).allow(null, '').optional(),
  preferred_language: Joi.string().valid(...supportedLanguages).optional()
}).min(1);

const shapeUser = (user) => ({
  id: user.id,
  full_name: user.full_name,
  phone: user.phone,
  email: user.email,
  preferred_language: user.preferred_language || 'en'
});

const shapeDevice = (device) => ({
  id: device.id,
  external_device_id: device.external_device_id,
  model: device.model,
  platform: device.platform,
  os_version: device.os_version,
  wireguard_ip_cidr: device.wireguard_ip_cidr || null,
  location_city: device.location_city || null,
  location_region: device.location_region || null,
  location_country: device.location_country || null,
  location_label: device.location_label || null
});

const shapeAuthResponse = ({ user, device, tokens }) => ({
  access_token: tokens.accessToken,
  refresh_token: tokens.refreshToken,
  token_type: 'Bearer',
  user: shapeUser(user),
  device: shapeDevice(device)
});

const shapeRegistrationResponse = ({ user, device }) => ({
  message: 'Account created. Sign in to continue.',
  user: shapeUser(user),
  device: shapeDevice(device)
});

const upsertDevice = async ({ userId, existingDevice, payload, location, now }) => {
  if (!existingDevice) {
    const deviceId = uuid();
    await db.run(
      `INSERT INTO devices
       (id, user_id, external_device_id, device_name, manufacturer, model, platform, os_version, app_version, push_token,
        location_lat, location_lng, location_accuracy, location_city, location_region, location_country, location_label,
        location_recorded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        deviceId,
        userId,
        payload.external_device_id,
        payload.device_name || null,
        payload.manufacturer || null,
        payload.model,
        payload.platform,
        payload.os_version,
        payload.app_version || null,
        payload.push_token || null,
        location?.latitude ?? null,
        location?.longitude ?? null,
        location?.accuracy ?? null,
        location?.city || null,
        location?.region || null,
        location?.country || null,
        location?.label || null,
        location ? now : null
      ]
    );
    return db.get('SELECT * FROM devices WHERE id = ?', [deviceId]);
  }

  await db.run(
    `UPDATE devices
     SET user_id = ?, device_name = ?, manufacturer = ?, model = ?, platform = ?, os_version = ?, app_version = ?, push_token = ?,
         location_lat = ?, location_lng = ?, location_accuracy = ?, location_city = ?, location_region = ?, location_country = ?,
         location_label = ?, location_recorded_at = ?, last_seen_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    [
      userId,
      payload.device_name || existingDevice.device_name,
      payload.manufacturer || existingDevice.manufacturer,
      payload.model,
      payload.platform,
      payload.os_version,
      payload.app_version || existingDevice.app_version,
      payload.push_token || existingDevice.push_token,
      location?.latitude ?? existingDevice.location_lat,
      location?.longitude ?? existingDevice.location_lng,
      location?.accuracy ?? existingDevice.location_accuracy,
      location?.city ?? existingDevice.location_city,
      location?.region ?? existingDevice.location_region,
      location?.country ?? existingDevice.location_country,
      location?.label ?? existingDevice.location_label,
      location ? now : existingDevice.location_recorded_at,
      existingDevice.id
    ]
  );

  return db.get('SELECT * FROM devices WHERE id = ?', [existingDevice.id]);
};

router.post('/register', async (req, res) => {
  try {
    const payload = await registrationSchema.validateAsync(req.body, { abortEarly: false });
    const now = new Date().toISOString();

    let user = await db.get('SELECT * FROM users WHERE phone = ?', [payload.phone]);

    if (!user) {
      const userId = uuid();
      await db.run(
        `INSERT INTO users
         (id, full_name, phone, email, pin_hash, preferred_language, terms_accepted_at, privacy_accepted_at, location_consent_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          payload.full_name,
          payload.phone,
          payload.email,
          hashSecret(payload.pin),
          payload.preferred_language,
          now,
          now,
          payload.consents.location_accepted ? now : null
        ]
      );
      user = await db.get('SELECT * FROM users WHERE id = ?', [userId]);
    } else {
      await db.run(
        `UPDATE users
         SET full_name = ?, email = ?, pin_hash = ?, preferred_language = ?,
             terms_accepted_at = ?, privacy_accepted_at = ?, location_consent_at = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          payload.full_name,
          payload.email,
          hashSecret(payload.pin),
          payload.preferred_language,
          now,
          now,
          payload.consents.location_accepted ? now : user.location_consent_at,
          user.id
        ]
      );
      user = await db.get('SELECT * FROM users WHERE id = ?', [user.id]);
    }

    let device = await db.get('SELECT * FROM devices WHERE external_device_id = ?', [payload.device.external_device_id]);
    device = await upsertDevice({
      userId: user.id,
      existingDevice: device,
      payload: payload.device,
      location: payload.location || null,
      now
    });

    res.status(201).json(shapeRegistrationResponse({ user, device }));
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid registration payload', fields: formatValidationError(error) });
    }
    console.error('Mobile registration error:', error);
    res.status(500).json({ error: 'Failed to register device' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const payload = await loginSchema.validateAsync(req.body, { abortEarly: false });
    const now = new Date().toISOString();

    const user = await db.get('SELECT * FROM users WHERE phone = ? AND status = ?', [payload.phone, 'active']);
    if (!user || !verifySecret(payload.pin, user.pin_hash)) {
      return res.status(401).json({
        error: 'Invalid phone number or PIN',
        fields: {
          phone: 'Check your phone number and PIN',
          pin: 'Check your phone number and PIN'
        }
      });
    }

    const existingDevice = await db.get('SELECT * FROM devices WHERE external_device_id = ?', [payload.device.external_device_id]);
    const device = await upsertDevice({
      userId: user.id,
      existingDevice,
      payload: payload.device,
      location: payload.location || null,
      now
    });

    const tokens = issueTokens({ userId: user.id, deviceId: device.id });
    await db.run(
      'INSERT INTO app_sessions (id, user_id, device_id, refresh_token_hash, expires_at) VALUES (?, ?, ?, ?, ?)',
      [tokens.refreshId, user.id, device.id, tokens.refreshTokenHash, tokens.refreshExpiresAt]
    );

    res.json(shapeAuthResponse({ user, device, tokens }));
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid login payload', fields: formatValidationError(error) });
    }
    console.error('Mobile login error:', error);
    res.status(500).json({ error: 'Failed to sign in' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.body?.refresh_token;
    if (!refreshToken) {
      return res.status(400).json({ error: 'refresh_token is required' });
    }

    const decoded = verifyRefreshToken(refreshToken);
    const session = await db.get(
      'SELECT * FROM app_sessions WHERE id = ? AND refresh_token_hash = ? AND revoked_at IS NULL',
      [decoded.refreshId, hashToken(refreshToken)]
    );

    if (!session || new Date(session.expires_at) <= new Date()) {
      return res.status(401).json({ error: 'Refresh token is invalid or expired' });
    }

    const user = await db.get('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    const device = await db.get('SELECT * FROM devices WHERE id = ?', [decoded.deviceId]);

    if (!user || !device) {
      return res.status(401).json({ error: 'Session is no longer valid' });
    }

    const tokens = issueTokens({ userId: user.id, deviceId: device.id });
    await db.run('UPDATE app_sessions SET revoked_at = CURRENT_TIMESTAMP WHERE id = ?', [session.id]);
    await db.run(
      'INSERT INTO app_sessions (id, user_id, device_id, refresh_token_hash, expires_at) VALUES (?, ?, ?, ?, ?)',
      [tokens.refreshId, user.id, device.id, tokens.refreshTokenHash, tokens.refreshExpiresAt]
    );

    res.json(shapeAuthResponse({ user, device, tokens }));
  } catch (error) {
    console.error('Mobile refresh error:', error);
    res.status(401).json({ error: 'Failed to refresh session' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({
    user: shapeUser(req.auth.user),
    device: shapeDevice(req.auth.device)
  });
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const payload = await profileSchema.validateAsync(req.body, { abortEarly: false });

    await db.run(
      `UPDATE users
       SET full_name = ?, email = ?, preferred_language = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        payload.full_name || req.auth.user.full_name,
        payload.email !== undefined ? (payload.email || null) : req.auth.user.email,
        payload.preferred_language || req.auth.user.preferred_language || 'en',
        req.auth.user.id
      ]
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.auth.user.id]);
    res.json({ user: shapeUser(user) });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid profile payload', fields: formatValidationError(error) });
    }
    console.error('Mobile profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;

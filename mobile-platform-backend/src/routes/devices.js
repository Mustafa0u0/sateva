const express = require('express');
const Joi = require('joi');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { formatValidationError } = require('../utils/validation');

const router = express.Router();

const locationSchema = Joi.object({
  latitude: Joi.number().min(-90).max(90).required(),
  longitude: Joi.number().min(-180).max(180).required(),
  accuracy: Joi.number().min(0).optional(),
  city: Joi.string().allow('', null).optional(),
  region: Joi.string().allow('', null).optional(),
  country: Joi.string().allow('', null).optional(),
  label: Joi.string().allow('', null).optional()
});

const photoSchema = Joi.object({
  base64: Joi.string().max(3_000_000).required(),
  mime_type: Joi.string().valid('image/jpeg', 'image/png').required()
});

router.use(requireAuth);

router.get('/current', async (req, res) => {
  res.json({
    device: req.auth.device
  });
});

router.post('/current/location', async (req, res) => {
  try {
    const payload = await locationSchema.validateAsync(req.body, { abortEarly: false });

    await db.run(
      `UPDATE devices
       SET location_lat = ?, location_lng = ?, location_accuracy = ?, location_city = ?, location_region = ?, location_country = ?,
           location_label = ?, location_recorded_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        payload.latitude,
        payload.longitude,
        payload.accuracy || null,
        payload.city || null,
        payload.region || null,
        payload.country || null,
        payload.label || null,
        req.auth.device.id
      ]
    );

    const device = await db.get('SELECT * FROM devices WHERE id = ?', [req.auth.device.id]);
    res.json({ device });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid location payload', fields: formatValidationError(error) });
    }
    console.error('Update location error:', error);
    res.status(500).json({ error: 'Failed to update device location' });
  }
});

router.post('/current/photo', async (req, res) => {
  try {
    const payload = await photoSchema.validateAsync(req.body, { abortEarly: false });

    await db.run(
      `UPDATE users
       SET profile_photo_base64 = ?, profile_photo_mime_type = ?, profile_photo_updated_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [payload.base64, payload.mime_type, req.auth.user.id]
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.auth.user.id]);
    res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        phone: user.phone,
        email: user.email,
        preferred_language: user.preferred_language || 'en',
        profile_photo: user.profile_photo_base64
          ? {
              base64: user.profile_photo_base64,
              mime_type: user.profile_photo_mime_type || 'image/jpeg'
            }
          : null
      }
    });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid photo payload', fields: formatValidationError(error) });
    }
    console.error('Update photo error:', error);
    res.status(500).json({ error: 'Failed to update profile photo' });
  }
});

module.exports = router;

const express = require('express');
const crypto = require('crypto');
const Joi = require('joi');
const { v4: uuid } = require('uuid');
const db = require('../db');
const { mdm } = require('../config');
const { requireAdminSecret } = require('../middleware/auth');
const { formatValidationError } = require('../utils/validation');
const googleAmapi = require('../services/googleAmapi');

const router = express.Router();

// ---------------------------------------------------------------------------
// Gate 1: the whole module is inert unless MDM_ENABLED=true. This runs before
// everything else (including the webhook) so a disabled deployment never
// touches an mdm_* table.
// ---------------------------------------------------------------------------
const requireMdmEnabled = (req, res, next) => {
  if (!mdm.enabled) {
    return res.status(503).json({ error: 'MDM not enabled' });
  }
  next();
};

router.use(requireMdmEnabled);

// ---------------------------------------------------------------------------
// Webhook (defined BEFORE requireAdminSecret so it is not gated by the admin
// secret — it authenticates via an HMAC signature instead). Google AMAPI status
// callbacks arrive here.
// ---------------------------------------------------------------------------
const verifyWebhookSignature = (req, res, next) => {
  if (!mdm.webhookSecret) {
    // Signature verification is mandatory; without a configured secret we
    // cannot trust any inbound webhook, so we refuse them all.
    return res.status(503).json({ error: 'MDM webhook secret is not configured' });
  }

  const provided = req.headers['x-mdm-signature'] || '';
  const expected = crypto
    .createHmac('sha256', mdm.webhookSecret)
    .update(JSON.stringify(req.body || {}))
    .digest('hex');

  const providedBuf = Buffer.from(provided);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  next();
};

const webhookSchema = Joi.object({
  google_device_id: Joi.string().required(),
  wifi_connected: Joi.boolean().optional(),
  vpn_active: Joi.boolean().optional(),
  hotspot_broadcasting: Joi.boolean().optional(),
  current_users: Joi.number().integer().min(0).optional(),
  data_used_today_mb: Joi.number().integer().min(0).optional(),
  revenue_today_cents: Joi.number().integer().min(0).optional()
}).unknown(true);

// Device status webhook (from hotspot devices)
router.post('/webhook/status', verifyWebhookSignature, async (req, res) => {
  try {
    const payload = await webhookSchema.validateAsync(req.body, { abortEarly: false });

    const device = await db.get('SELECT * FROM mdm_devices WHERE google_device_id = ?', [
      payload.google_device_id
    ]);
    if (!device) {
      return res.status(404).json({ error: 'Unknown device' });
    }

    await db.run(
      `INSERT INTO mdm_device_status
        (id, device_id, wifi_connected, vpn_active, hotspot_broadcasting, current_users, data_used_today_mb, revenue_today_cents, reported_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
      [
        uuid(),
        device.id,
        payload.wifi_connected ? 1 : 0,
        payload.vpn_active ? 1 : 0,
        payload.hotspot_broadcasting ? 1 : 0,
        payload.current_users || 0,
        payload.data_used_today_mb || 0,
        payload.revenue_today_cents || 0
      ]
    );

    await db.run(
      "UPDATE mdm_devices SET last_check_in_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [device.id]
    );

    res.json({ received: true });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid status payload', fields: formatValidationError(error) });
    }
    console.error('MDM webhook error:', error);
    res.status(500).json({ error: 'Failed to record device status' });
  }
});

// Google MDM enrollment webhook (when device actually enrolls with Google)
const enrollmentWebhookSchema = Joi.object({
  device_id: Joi.string().required(),
  google_device_id: Joi.string().required(),
  action: Joi.string().valid('enrolled', 'unenrolled').required()
}).unknown(true);

router.post('/webhook/enrollment', async (req, res) => {
  try {
    const payload = await enrollmentWebhookSchema.validateAsync(req.body, { abortEarly: false });

    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [payload.device_id]);
    if (!device) {
      return res.status(404).json({ error: 'Unknown device' });
    }

    if (payload.action === 'enrolled') {
      // Update device with google_device_id and set status to enrolled
      await db.run(
        `UPDATE mdm_devices 
         SET google_device_id = ?, enrollment_status = 'enrolled', updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [payload.google_device_id, device.id]
      );
    } else if (payload.action === 'unenrolled') {
      // Remove google_device_id and set status to pending
      await db.run(
        `UPDATE mdm_devices 
         SET google_device_id = NULL, enrollment_status = 'pending', updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [device.id]
      );
    }

    res.json({ received: true });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid enrollment payload', fields: formatValidationError(error) });
    }
    console.error('MDM enrollment webhook error:', error);
    res.status(500).json({ error: 'Failed to record enrollment status' });
  }
});

// ---------------------------------------------------------------------------
// Gate 2: everything below requires the admin secret (x-admin-secret).
// ---------------------------------------------------------------------------
router.use(requireAdminSecret);

// ----- Devices -------------------------------------------------------------
const deviceSchema = Joi.object({
  name: Joi.string().min(1).max(120).required(),
  serial_number: Joi.string().max(120).allow('', null).optional(),
  imei: Joi.string().max(20).allow('', null).optional(),
  model: Joi.string().max(120).allow('', null).optional(),
  group: Joi.string().max(50).allow('', null).optional().default('default')
});

router.post('/devices', async (req, res) => {
  try {
    const payload = await deviceSchema.validateAsync(req.body, { abortEarly: false });
    const id = uuid();
    
    // First, check if the table has these columns, if not add them
    try {
      await db.run(`
        ALTER TABLE mdm_devices 
        ADD COLUMN imei TEXT
      `);
    } catch (e) {
      // Column might already exist
    }
    
    try {
      await db.run(`
        ALTER TABLE mdm_devices 
        ADD COLUMN model TEXT
      `);
    } catch (e) {
      // Column might already exist
    }
    
    try {
      await db.run(`
        ALTER TABLE mdm_devices 
        ADD COLUMN device_group TEXT DEFAULT 'default'
      `);
    } catch (e) {
      // Column might already exist
    }
    
    await db.run(
      `INSERT INTO mdm_devices (id, name, serial_number, imei, model, device_group, enrollment_status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [
        id, 
        payload.name, 
        payload.serial_number || null,
        payload.imei || null,
        payload.model || null,
        payload.group || 'default'
      ]
    );
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [id]);
    res.status(201).json({ device });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid device payload', fields: formatValidationError(error) });
    }
    console.error('MDM create device error:', error);
    res.status(500).json({ error: 'Failed to create device' });
  }
});

router.get('/devices', async (req, res) => {
  try {
    const devices = await db.all(
      `SELECT d.*,
              s.wifi_connected, s.vpn_active, s.hotspot_broadcasting,
              s.current_users, s.data_used_today_mb, s.revenue_today_cents, s.reported_at
       FROM mdm_devices d
       LEFT JOIN mdm_device_status s ON s.id = (
         SELECT id FROM mdm_device_status WHERE device_id = d.id ORDER BY reported_at DESC LIMIT 1
       )
       ORDER BY d.created_at DESC`
    );
    
    // Ensure enrollment status is consistent with google_device_id presence
    const correctedDevices = devices.map(device => ({
      ...device,
      enrollment_status: device.google_device_id ? 
        (device.enrollment_status === 'retired' ? 'retired' : 'enrolled') : 
        (device.enrollment_status === 'retired' ? 'retired' : 'pending')
    }));
    
    res.json({ devices: correctedDevices });
  } catch (error) {
    console.error('MDM list devices error:', error);
    res.status(500).json({ error: 'Failed to load devices' });
  }
});

router.get('/devices/:id', async (req, res) => {
  try {
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [req.params.id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    const status = await db.get(
      'SELECT * FROM mdm_device_status WHERE device_id = ? ORDER BY reported_at DESC LIMIT 1',
      [device.id]
    );
    const enrollment = await db.get(
      'SELECT * FROM mdm_enrollments WHERE device_id = ? ORDER BY created_at DESC LIMIT 1',
      [device.id]
    );
    res.json({ device, status: status || null, enrollment: enrollment || null });
  } catch (error) {
    console.error('MDM device detail error:', error);
    res.status(500).json({ error: 'Failed to load device' });
  }
});

router.delete('/devices/:id', async (req, res) => {
  try {
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [req.params.id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    // Best-effort unenroll from Google; never block the soft delete on it.
    if (device.google_device_id) {
      await googleAmapi.unenrollDevice(device.google_device_id);
    }

    await db.run(
      "UPDATE mdm_devices SET enrollment_status = 'retired', updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [device.id]
    );
    const updated = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [device.id]);
    res.json({ device: updated });
  } catch (error) {
    console.error('MDM retire device error:', error);
    res.status(500).json({ error: 'Failed to retire device' });
  }
});

// ----- Enrollment ----------------------------------------------------------
router.post('/devices/:id/enroll', async (req, res) => {
  try {
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [req.params.id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const result = await googleAmapi.createEnrollmentToken(device.id);
    if (!result.success) {
      return res.status(502).json({ error: `Failed to create enrollment token: ${result.error}` });
    }

    const token = result.data || {};
    const enrollmentId = uuid();
    await db.run(
      `INSERT INTO mdm_enrollments (id, device_id, enrollment_token, qr_code_payload, expires_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        enrollmentId,
        device.id,
        token.value || null,
        token.qrCode || null,
        token.expirationTimestamp || null
      ]
    );

    // Keep status as 'pending' until device actually enrolls with Google
    // Status will be updated to 'enrolled' when Google sends webhook notification
    await db.run(
      "UPDATE mdm_devices SET updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [device.id]
    );

    const enrollment = await db.get('SELECT * FROM mdm_enrollments WHERE id = ?', [enrollmentId]);
    res.status(201).json({ enrollment });
  } catch (error) {
    console.error('MDM enroll error:', error);
    res.status(500).json({ error: 'Failed to enroll device' });
  }
});

router.get('/devices/:id/enrollment', async (req, res) => {
  try {
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [req.params.id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    const enrollment = await db.get(
      'SELECT * FROM mdm_enrollments WHERE device_id = ? ORDER BY created_at DESC LIMIT 1',
      [device.id]
    );
    res.json({ enrollment: enrollment || null, enrollment_status: device.enrollment_status });
  } catch (error) {
    console.error('MDM enrollment fetch error:', error);
    res.status(500).json({ error: 'Failed to load enrollment' });
  }
});

// ----- Policies ------------------------------------------------------------
const policySchemas = {
  wifi: Joi.object({
    ssid: Joi.string().min(1).max(64).required(),
    password: Joi.string().allow('', null).max(128).optional(),
    security_type: Joi.string().valid('none', 'wpa2', 'wpa3').default('wpa2'),
    auto_join: Joi.boolean().default(true),
    hidden: Joi.boolean().default(false)
  }),
  vpn: Joi.object({
    private_key: Joi.string().allow('', null).optional(),
    public_key: Joi.string().allow('', null).optional(),
    server_endpoint: Joi.string().max(255).required(),
    allowed_ips: Joi.string().max(255).default('0.0.0.0/0'),
    always_on: Joi.boolean().default(true),
    killswitch: Joi.boolean().default(true)
  }),
  hotspot: Joi.object({
    broadcast_ssid: Joi.string().min(1).max(64).required(),
    password: Joi.string().allow('', null).max(128).optional(),
    security: Joi.string().valid('none', 'wpa2', 'wpa3').default('wpa2'),
    captive_portal_url: Joi.string().uri().allow('', null).optional(),
    max_users: Joi.number().integer().min(1).max(255).default(32)
  }),
  branding: Joi.object({
    app_name: Joi.string().max(120).allow('', null).optional(),
    logo_base64: Joi.string().allow('', null).optional(),
    primary_color: Joi.string().max(20).allow('', null).optional(),
    language: Joi.string().max(10).allow('', null).optional(),
    device_display_name: Joi.string().max(120).allow('', null).optional()
  }),
  quota: Joi.object({
    plans: Joi.array()
      .items(
        Joi.object({
          data_cap_mb: Joi.number().integer().min(0).required(),
          time_limit_minutes: Joi.number().integer().min(0).required(),
          price_cents: Joi.number().integer().min(0).required()
        })
      )
      .default([]),
    enforcement: Joi.string().valid('throttle', 'block').default('block')
  }),
  security: Joi.object({
    require_password: Joi.boolean().default(true),
    min_password_length: Joi.number().integer().min(4).max(16).default(6),
    password_quality: Joi.string().valid('any', 'numeric', 'alphabetic', 'alphanumeric', 'complex').default('numeric'),
    screen_lock_timeout: Joi.number().integer().min(0).default(60),
    max_failed_attempts: Joi.number().integer().min(3).max(10).default(5),
    encryption_required: Joi.boolean().default(false),
    developer_options_disabled: Joi.boolean().default(true),
    factory_reset_disabled: Joi.boolean().default(false)
  }),
  apps: Joi.object({
    allowed_apps: Joi.array().items(Joi.string()).default([]),
    blocked_apps: Joi.array().items(Joi.string()).default([]),
    system_apps_disabled: Joi.boolean().default(false),
    install_unknown_sources: Joi.boolean().default(false),
    auto_update_mode: Joi.string().valid('default', 'postpone', 'wifi_only').default('wifi_only'),
    default_permission_policy: Joi.string().valid('prompt', 'grant', 'deny').default('prompt')
  })
};

const createPolicyHandler = (policyType) => async (req, res) => {
  try {
    // device_id travels alongside the policy fields in the request body; pull it
    // out before validating so the policy schema only sees its own fields.
    const { device_id: deviceId, ...policyBody } = req.body || {};
    if (!deviceId) {
      return res.status(400).json({ error: 'device_id is required' });
    }

    const schema = policySchemas[policyType];
    const config = await schema.validateAsync(policyBody, { abortEarly: false });

    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [deviceId]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const id = uuid();
    await db.run(
      `INSERT INTO mdm_policies (id, device_id, policy_type, config_json, active)
       VALUES (?, ?, ?, ?, 1)`,
      [id, deviceId, policyType, JSON.stringify(config)]
    );
    const policy = await db.get('SELECT * FROM mdm_policies WHERE id = ?', [id]);
    res.status(201).json({ policy });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: `Invalid ${policyType} policy`, fields: formatValidationError(error) });
    }
    console.error(`MDM create ${policyType} policy error:`, error);
    res.status(500).json({ error: 'Failed to create policy' });
  }
};

router.post('/policies/wifi', createPolicyHandler('wifi'));
router.post('/policies/vpn', createPolicyHandler('vpn'));
router.post('/policies/hotspot', createPolicyHandler('hotspot'));
router.post('/policies/branding', createPolicyHandler('branding'));
router.post('/policies/quota', createPolicyHandler('quota'));
router.post('/policies/security', createPolicyHandler('security'));
router.post('/policies/apps', createPolicyHandler('apps'));

router.get('/policies/:deviceId', async (req, res) => {
  try {
    const policies = await db.all(
      'SELECT * FROM mdm_policies WHERE device_id = ? ORDER BY policy_type, created_at DESC',
      [req.params.deviceId]
    );
    res.json({ policies });
  } catch (error) {
    console.error('MDM list policies error:', error);
    res.status(500).json({ error: 'Failed to load policies' });
  }
});

router.put('/policies/:id', async (req, res) => {
  try {
    const policy = await db.get('SELECT * FROM mdm_policies WHERE id = ?', [req.params.id]);
    if (!policy) {
      return res.status(404).json({ error: 'Policy not found' });
    }

    const schema = policySchemas[policy.policy_type];
    if (!schema) {
      return res.status(400).json({ error: 'Unknown policy type' });
    }
    const config = await schema.validateAsync(req.body, { abortEarly: false });

    await db.run(
      "UPDATE mdm_policies SET config_json = ?, pushed_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [JSON.stringify(config), policy.id]
    );
    const updated = await db.get('SELECT * FROM mdm_policies WHERE id = ?', [policy.id]);
    res.json({ policy: updated });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid policy payload', fields: formatValidationError(error) });
    }
    console.error('MDM update policy error:', error);
    res.status(500).json({ error: 'Failed to update policy' });
  }
});

// Translate one stored policy into a partial AMAPI Policy resource. AMAPI patch
// merges partials, so each policy type contributes the fields it owns. This is a
// pragmatic best-effort mapping; bits without a native AMAPI field are carried
// under the device's custom non-compliance-free metadata.
const serializePolicyForAmapi = (policyType, config) => {
  switch (policyType) {
    case 'wifi':
      return {
        openNetworkConfiguration: {
          NetworkConfigurations: [
            {
              GUID: `sateva-wifi-${config.ssid}`,
              Name: config.ssid,
              Type: 'WiFi',
              WiFi: {
                SSID: config.ssid,
                HiddenSSID: Boolean(config.hidden),
                AutoConnect: Boolean(config.auto_join),
                Security: config.security_type === 'none' ? 'None' : 'WPA-PSK',
                ...(config.password ? { Passphrase: config.password } : {})
              }
            }
          ]
        }
      };
    case 'hotspot':
      return {
        tetheringConfigDisabled: false,
        sateva: { hotspot: config }
      };
    case 'vpn':
      return {
        alwaysOnVpnPackage: config.always_on
          ? { packageName: 'com.sateva.mobile', lockdownEnabled: Boolean(config.killswitch) }
          : undefined,
        sateva: { vpn: config }
      };
    case 'branding':
      return { sateva: { branding: config } };
    case 'quota':
      return { sateva: { quota: config } };
    case 'security':
      return {
        passwordRequirements: config.require_password ? {
          passwordMinimumLength: config.min_password_length || 6,
          passwordQuality: config.password_quality === 'complex' ? 'COMPLEXITY_HIGH' :
                          config.password_quality === 'alphanumeric' ? 'COMPLEXITY_MEDIUM' :
                          config.password_quality === 'alphabetic' ? 'COMPLEXITY_LOW' :
                          'NUMERIC',
          maximumFailedPasswordsForWipe: config.max_failed_attempts || 5
        } : undefined,
        screenCaptureDisabled: false,
        factoryResetDisabled: Boolean(config.factory_reset_disabled),
        debuggingFeaturesAllowed: !Boolean(config.developer_options_disabled),
        sateva: { security: config }
      };
    case 'apps':
      return {
        applications: [
          ...config.allowed_apps?.map(pkg => ({
            packageName: pkg,
            installType: 'FORCE_INSTALLED'
          })) || [],
          ...config.blocked_apps?.map(pkg => ({
            packageName: pkg,
            installType: 'BLOCKED'
          })) || []
        ],
        systemAppsDisabled: Boolean(config.system_apps_disabled),
        unknownSourcesAllowed: Boolean(config.install_unknown_sources),
        autoUpdateMode: config.auto_update_mode === 'postpone' ? 'POSTPONE' : 
                       config.auto_update_mode === 'wifi_only' ? 'WIFI_ONLY' : 
                       'AUTO_UPDATE_DEFAULT',
        defaultPermissionPolicy: config.default_permission_policy === 'grant' ? 'GRANT' :
                                config.default_permission_policy === 'deny' ? 'DENY' :
                                'PROMPT',
        sateva: { apps: config }
      };
    default:
      return { sateva: { [policyType]: config } };
  }
};

router.post('/policies/:id/push', async (req, res) => {
  try {
    const policy = await db.get('SELECT * FROM mdm_policies WHERE id = ?', [req.params.id]);
    if (!policy) {
      return res.status(404).json({ error: 'Policy not found' });
    }
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [policy.device_id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    if (!device.google_device_id) {
      return res.status(409).json({ error: 'Device is not enrolled with Google yet' });
    }

    const config = policy.config_json ? JSON.parse(policy.config_json) : {};
    const amapiPolicy = serializePolicyForAmapi(policy.policy_type, config);
    const result = await googleAmapi.pushPolicy(device.google_device_id, amapiPolicy);
    if (!result.success) {
      return res.status(502).json({ error: `Failed to push policy: ${result.error}` });
    }

    await db.run(
      "UPDATE mdm_policies SET pushed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
      [policy.id]
    );
    const updated = await db.get('SELECT * FROM mdm_policies WHERE id = ?', [policy.id]);
    res.json({ policy: updated, pushed: true });
  } catch (error) {
    console.error('MDM push policy error:', error);
    res.status(500).json({ error: 'Failed to push policy' });
  }
});

// ----- Device Commands -----------------------------------------------------
router.post('/devices/:id/command', async (req, res) => {
  try {
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [req.params.id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    
    if (!device.google_device_id) {
      return res.status(409).json({ error: 'Device is not enrolled with Google yet' });
    }
    
    const { command } = req.body;
    const validCommands = ['reboot', 'lock', 'unlock', 'wipe', 'sync', 'disable_network', 'enable_network', 'reset_password'];
    
    if (!command || !validCommands.includes(command)) {
      return res.status(400).json({ 
        error: 'Invalid command',
        validCommands: validCommands
      });
    }
    
    let amapiCommand = {};
    
    switch (command) {
      case 'reboot':
        amapiCommand = { type: 'REBOOT' };
        break;
      case 'lock':
        amapiCommand = { type: 'LOCK' };
        break;
      case 'unlock':
        amapiCommand = { type: 'UNLOCK' };
        break;
      case 'wipe':
        amapiCommand = { type: 'RESET_PASSWORD', resetPasswordFlags: ['WIPE_DATA'] };
        break;
      case 'reset_password':
        amapiCommand = { type: 'RESET_PASSWORD' };
        break;
      case 'sync':
        amapiCommand = { type: 'DEVICE_REQUEST_SYNC' };
        break;
      case 'disable_network':
        amapiCommand = { 
          type: 'SET_NEW_POLICY',
          policy: { 
            dataRoamingDisabled: true,
            wifiConfigDisabled: true,
            sateva: { network_disabled: true }
          }
        };
        break;
      case 'enable_network':
        amapiCommand = { 
          type: 'SET_NEW_POLICY',
          policy: { 
            dataRoamingDisabled: false,
            wifiConfigDisabled: false,
            sateva: { network_disabled: false }
          }
        };
        break;
      default:
        return res.status(400).json({ error: 'Unsupported command' });
    }
    
    const result = await googleAmapi.sendCommand(device.google_device_id, amapiCommand);
    if (!result.success) {
      return res.status(502).json({ error: `Failed to send command: ${result.error}` });
    }
    
    // Log command in database
    await db.run(
      `INSERT INTO mdm_command_log (id, device_id, command, status, created_at)
       VALUES (?, ?, ?, 'sent', CURRENT_TIMESTAMP)`,
      [uuid(), device.id, command]
    );
    
    res.json({ 
      success: true, 
      command: command,
      device_id: device.id,
      message: `Command '${command}' sent successfully`
    });
    
  } catch (error) {
    console.error('MDM command error:', error);
    res.status(500).json({ error: 'Failed to send command' });
  }
});

// ----- Status --------------------------------------------------------------
router.get('/devices/:id/status', async (req, res) => {
  try {
    const device = await db.get('SELECT * FROM mdm_devices WHERE id = ?', [req.params.id]);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    const status = await db.get(
      'SELECT * FROM mdm_device_status WHERE device_id = ? ORDER BY reported_at DESC LIMIT 1',
      [device.id]
    );
    res.json({ status: status || null });
  } catch (error) {
    console.error('MDM status error:', error);
    res.status(500).json({ error: 'Failed to load device status' });
  }
});

module.exports = router;

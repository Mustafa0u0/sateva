const database = require('../models/database');
const sessionManager = require('../utils/sessionManager');
const {
  generateVoucherCode,
  generateVoucherQR,
  generateWireGuardConfig
} = require('../utils/helpers');

const normalizeClientIP = (clientIP = '') => clientIP.replace(/^::ffff:/, '').split('/')[0];

const buildSessionQuery = `
  SELECT s.*, p.name as plan_name, p.up_mbps, p.down_mbps, p.bytes_quota as plan_bytes_quota,
         u.display_name, v.code as voucher_code, v.expires_at as voucher_expires_at,
         v.remaining_seconds, v.remaining_bytes as voucher_remaining_bytes
  FROM sessions s
  JOIN plans p ON s.plan_id = p.id
  JOIN users u ON s.user_id = u.id
  LEFT JOIN vouchers v ON s.voucher_id = v.id
`;

const buildSessionResponse = (session) => {
  const now = new Date();
  const expiresAt = new Date(session.expires_at);
  const remainingTime = Math.max(0, expiresAt.getTime() - now.getTime());
  const planBytesQuota = session.plan_bytes_quota ?? session.bytes_quota ?? null;
  const voucherRemainingBytes = session.voucher_remaining_bytes ?? null;
  const currentSessionBytesUsed = session.bytes_used || 0;
  const effectiveVoucherRemaining = voucherRemainingBytes != null
    ? Math.max(0, voucherRemainingBytes - currentSessionBytesUsed)
    : null;
  const historicalVoucherBytesUsed = (planBytesQuota != null && voucherRemainingBytes != null)
    ? Math.max(0, planBytesQuota - voucherRemainingBytes)
    : 0;
  const totalBytesUsed = planBytesQuota != null
    ? Math.max(0, planBytesQuota - (effectiveVoucherRemaining ?? 0))
    : currentSessionBytesUsed + historicalVoucherBytesUsed;
  const remainingBytes = planBytesQuota != null
    ? Math.max(0, planBytesQuota - totalBytesUsed)
    : null;

  let voucherRemainingTime = null;
  if (session.voucher_expires_at) {
    const voucherExpiresAt = new Date(session.voucher_expires_at);
    voucherRemainingTime = Math.max(0, voucherExpiresAt.getTime() - now.getTime());
  }

  const effectiveRemainingTime = voucherRemainingTime !== null
    ? Math.min(remainingTime, voucherRemainingTime)
    : remainingTime;

  return {
    id: session.id,
    plan: session.plan_name,
    voucher_code: session.voucher_code,
    client_ip: session.client_ip,
    expires_at: session.expires_at,
    bytes_used: totalBytesUsed,
    session_bytes_used: currentSessionBytesUsed,
    voucher_bytes_used: historicalVoucherBytesUsed,
    bytes_quota: planBytesQuota,
    remaining_time: Math.floor(effectiveRemainingTime / 1000),
    remaining_bytes: remainingBytes,
    user_name: session.display_name,
    voucher_expires_at: session.voucher_expires_at,
    voucher_remaining_bytes: effectiveVoucherRemaining ?? remainingBytes,
    plan_bytes_quota: planBytesQuota,
    session_bytes_quota: session.bytes_quota
  };
};

const findOrCreateMobileUser = async ({ voucherCode, displayName, externalUserId }) => {
  const syntheticEmail = externalUserId
    ? `mobile_${externalUserId}@temp.local`
    : `voucher_${voucherCode}@temp.local`;

  let user = await database.get('SELECT id, display_name FROM users WHERE email = ?', [syntheticEmail]);
  if (user) {
    if (displayName && user.display_name !== displayName) {
      await database.run('UPDATE users SET display_name = ? WHERE id = ?', [displayName, user.id]);
      user.display_name = displayName;
    }
    return user;
  }

  const result = await database.run(
    'INSERT INTO users (email, display_name, role) VALUES (?, ?, ?)',
    [syntheticEmail, displayName || `Mobile User ${voucherCode}`, 'user']
  );

  return {
    id: result.id,
    display_name: displayName || `Mobile User ${voucherCode}`
  };
};

const listPlans = async (req, res) => {
  try {
    const plans = await database.all(
      `SELECT id, name, up_mbps, down_mbps, validity_seconds, bytes_quota, price, created_at
       FROM plans
       WHERE archived_at IS NULL
       ORDER BY created_at DESC`
    );
    res.json({ plans });
  } catch (error) {
    console.error('Internal list plans error:', error);
    res.status(500).json({ error: 'Failed to list plans' });
  }
};

const createVoucher = async (req, res) => {
  try {
    const { plan_id, count = 1, expires_at } = req.body;

    if (!plan_id) {
      return res.status(400).json({ error: 'plan_id is required' });
    }

    const plan = await database.get(
      'SELECT * FROM plans WHERE id = ? AND archived_at IS NULL',
      [plan_id]
    );
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const voucherCount = Math.max(1, Math.min(10, parseInt(count, 10) || 1));
    const vouchers = [];

    for (let i = 0; i < voucherCount; i += 1) {
      const code = generateVoucherCode();
      const qrPath = await generateVoucherQR(code);
      const result = await database.run(
        'INSERT INTO vouchers (code, plan_id, expires_at, qr_path, remaining_seconds, remaining_bytes) VALUES (?, ?, ?, ?, ?, ?)',
        [code, plan_id, expires_at || null, qrPath, plan.validity_seconds, plan.bytes_quota]
      );

      vouchers.push({
        id: result.id,
        code,
        plan_id,
        plan_name: plan.name,
        qr_path: qrPath,
        expires_at: expires_at || null
      });
    }

    res.status(201).json({
      vouchers,
      message: `${vouchers.length} voucher(s) created`
    });
  } catch (error) {
    console.error('Internal create voucher error:', error);
    res.status(500).json({ error: 'Failed to create voucher' });
  }
};

const createWireGuardPeer = async (req, res) => {
  try {
    const { name, description, external_user_id, external_device_id } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'name is required' });
    }

    const wgConfig = await generateWireGuardConfig({
      id: external_device_id || `mobile_peer_${Date.now()}`,
      display_name: name
    });

    const result = await database.run(
      'INSERT INTO wg_peers (name, description, pubkey, privkey_enc, ip_cidr, conf_path, qr_png_path, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        name,
        description || `Mobile peer for ${external_user_id || 'unknown-user'}`,
        wgConfig.pubkey,
        wgConfig.privkey,
        wgConfig.ip_cidr,
        wgConfig.conf_path,
        wgConfig.qr_path,
        'active'
      ]
    );

    res.status(201).json({
      peer: {
        id: result.id,
        name,
        description,
        ip_cidr: wgConfig.ip_cidr,
        public_key: wgConfig.pubkey,
        qr_path: wgConfig.qr_path,
        conf_path: wgConfig.conf_path,
        config_content: wgConfig.config_content
      }
    });
  } catch (error) {
    console.error('Internal create WireGuard peer error:', error);
    res.status(500).json({ error: 'Failed to create WireGuard peer' });
  }
};

const activateSession = async (req, res) => {
  try {
    const { voucher_code, client_ip, display_name, external_user_id } = req.body;
    const clientIP = normalizeClientIP(client_ip);

    if (!voucher_code || !clientIP) {
      return res.status(400).json({ error: 'voucher_code and client_ip are required' });
    }

    const voucher = await database.get(
      `SELECT v.*, p.name as plan_name, p.up_mbps, p.down_mbps, p.validity_seconds, p.bytes_quota
       FROM vouchers v
       JOIN plans p ON v.plan_id = p.id
       WHERE v.code = ? AND v.status != ?`,
      [voucher_code, 'disabled']
    );

    if (!voucher) {
      return res.status(404).json({ error: 'Invalid voucher code' });
    }

    if (voucher.expires_at && new Date() > new Date(voucher.expires_at)) {
      await database.run('UPDATE vouchers SET status = ? WHERE id = ?', ['disabled', voucher.id]);
      return res.status(410).json({ error: 'This voucher has expired and cannot be used' });
    }

    const existingSession = await database.get(
      `${buildSessionQuery}
       WHERE s.voucher_id = ? AND s.client_ip = ? AND s.status = ?
       ORDER BY s.start_at DESC LIMIT 1`,
      [voucher.id, clientIP, 'active']
    );

    if (existingSession) {
      try {
        await sessionManager.updateSessionUsage(existingSession.id, clientIP);
        const refreshedSession = await database.get(
          `${buildSessionQuery}
           WHERE s.id = ?`,
          [existingSession.id]
        );
        if (refreshedSession) {
          return res.json({
            session: buildSessionResponse(refreshedSession),
            created: false
          });
        }
      } catch (error) {
        console.warn('Could not refresh existing session usage:', error.message);
      }

      return res.json({
        session: buildSessionResponse(existingSession),
        created: false
      });
    }

    let remainingSeconds = voucher.remaining_seconds;
    if (remainingSeconds == null) {
      remainingSeconds = voucher.validity_seconds;
      if (remainingSeconds != null) {
        await database.run(
          'UPDATE vouchers SET remaining_seconds = ? WHERE id = ? AND remaining_seconds IS NULL',
          [remainingSeconds, voucher.id]
        );
      }
    }

    if (!remainingSeconds || remainingSeconds <= 0) {
      return res.status(410).json({ error: 'This voucher has no time remaining' });
    }

    let remainingBytes = voucher.remaining_bytes;
    if (remainingBytes == null) {
      remainingBytes = voucher.bytes_quota;
      if (remainingBytes != null) {
        await database.run(
          'UPDATE vouchers SET remaining_bytes = ? WHERE id = ? AND remaining_bytes IS NULL',
          [remainingBytes, voucher.id]
        );
      }
    }

    if (remainingBytes != null && remainingBytes <= 0) {
      return res.status(410).json({ error: 'This voucher has no data remaining' });
    }

    const user = await findOrCreateMobileUser({
      voucherCode: voucher_code,
      display_name,
      externalUserId: external_user_id
    });

    await database.run(
      'UPDATE vouchers SET status = ?, used_by_user_id = ?, used_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['used', user.id, voucher.id]
    );

    const expiresAt = new Date(Date.now() + remainingSeconds * 1000);
    const sessionBytesQuota = remainingBytes ?? voucher.bytes_quota ?? null;

    const sessionResult = await database.run(
      'INSERT INTO sessions (user_id, client_ip, plan_id, voucher_id, expires_at, bytes_quota) VALUES (?, ?, ?, ?, ?, ?)',
      [user.id, clientIP, voucher.plan_id, voucher.id, expiresAt.toISOString(), sessionBytesQuota]
    );

    await database.run(
      'INSERT INTO voucher_usage_history (voucher_id, user_id, client_ip, session_id) VALUES (?, ?, ?, ?)',
      [voucher.id, user.id, clientIP, sessionResult.id]
    );

    const session = await database.get(
      `${buildSessionQuery}
       WHERE s.id = ?`,
      [sessionResult.id]
    );

    await sessionManager.authorizeSession(session, {
      id: voucher.plan_id,
      name: voucher.plan_name,
      up_mbps: voucher.up_mbps,
      down_mbps: voucher.down_mbps
    });

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [
        user.id,
        'mobile_session_activate',
        `voucher:${voucher_code}`,
        `Activated via internal mobile bridge for ${clientIP}`,
        clientIP
      ]
    );

    res.status(201).json({
      session: buildSessionResponse(session),
      created: true
    });
  } catch (error) {
    console.error('Internal activate session error:', error);
    res.status(500).json({ error: 'Failed to activate session' });
  }
};

const getSessionByVoucherAndIp = async (req, res) => {
  try {
    const voucherCode = req.query.voucher_code;
    const clientIP = normalizeClientIP(req.query.client_ip || '');

    if (!voucherCode || !clientIP) {
      return res.status(400).json({ error: 'voucher_code and client_ip are required' });
    }

    const session = await database.get(
      `${buildSessionQuery}
       WHERE v.code = ? AND s.client_ip = ? AND s.status = ?
       ORDER BY s.start_at DESC LIMIT 1`,
      [voucherCode, clientIP, 'active']
    );

    if (!session) {
      return res.status(404).json({ error: 'No active session found' });
    }

    try {
      await sessionManager.updateSessionUsage(session.id, clientIP);
      const updatedSession = await database.get(
        `${buildSessionQuery}
         WHERE s.id = ?`,
        [session.id]
      );

      return res.json({ session: buildSessionResponse(updatedSession || session) });
    } catch (error) {
      console.warn('Could not update session usage for internal lookup:', error.message);
    }

    res.json({ session: buildSessionResponse(session) });
  } catch (error) {
    console.error('Internal get session error:', error);
    res.status(500).json({ error: 'Failed to get session' });
  }
};

module.exports = {
  listPlans,
  createVoucher,
  createWireGuardPeer,
  activateSession,
  getSessionByVoucherAndIp
};

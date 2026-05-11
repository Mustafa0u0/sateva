const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const database = require('../models/database');
const { getClientIP } = require('../middleware/auth');

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '24h' });
};

const adminLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = await database.get(
      'SELECT id, username, email, display_name, password_hash, role, status FROM users WHERE username = ? AND role = ?',
      [username, 'admin']
    );

    if (!user || user.status !== 'active') {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateToken(user.id);

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [user.id, 'admin_login', 'system', getClientIP(req)]
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        display_name: user.display_name,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
};

const redeemVoucher = async (req, res) => {
  try {
    const { code } = req.body;
    const rawClientIP = getClientIP(req);
    
    // Clean IPv6-mapped IPv4 addresses (::ffff:10.200.0.5 -> 10.200.0.5)
    const clientIP = rawClientIP.replace(/^::ffff:/, '');

    if (!code) {
      return res.status(400).json({ error: 'Voucher code required' });
    }

    const voucher = await database.get(
      `SELECT v.*, p.name as plan_name, p.up_mbps, p.down_mbps, p.validity_seconds, p.bytes_quota
       FROM vouchers v 
       JOIN plans p ON v.plan_id = p.id 
       WHERE v.code = ? AND v.status != ?`,
      [code, 'disabled']
    );

    if (!voucher) {
      return res.status(404).json({ error: 'Invalid voucher code' });
    }

    // Check voucher expiry
    if (voucher.expires_at && new Date() > new Date(voucher.expires_at)) {
      // Mark voucher as disabled since it's expired
      await database.run(
        'UPDATE vouchers SET status = ? WHERE id = ?',
        ['disabled', voucher.id]
      );
      
      return res.status(410).json({ error: 'This voucher has expired and cannot be used' });
    }

    let remainingSeconds = voucher.remaining_seconds;
    if (remainingSeconds === null || remainingSeconds === undefined) {
      remainingSeconds = voucher.validity_seconds;
      if (remainingSeconds !== null && remainingSeconds !== undefined) {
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
    if (remainingBytes === null || remainingBytes === undefined) {
      remainingBytes = voucher.bytes_quota;
      if (remainingBytes !== null && remainingBytes !== undefined) {
        await database.run(
          'UPDATE vouchers SET remaining_bytes = ? WHERE id = ? AND remaining_bytes IS NULL',
          [remainingBytes, voucher.id]
        );
      }
    }
    if (remainingBytes !== null && remainingBytes <= 0) {
      return res.status(410).json({ error: 'This voucher has no data remaining' });
    }
    const sessionBytesQuota = remainingBytes ?? voucher.bytes_quota ?? null;
    const planBytesQuota = voucher.bytes_quota ?? null;
    const voucherBytesUsed = (planBytesQuota != null && remainingBytes != null)
      ? Math.max(0, planBytesQuota - remainingBytes)
      : null;

    let user = await database.get(
      'SELECT id FROM users WHERE email = ?',
      [`voucher_${code}@temp.local`]
    );

    if (!user) {
      const result = await database.run(
        'INSERT INTO users (email, display_name, role) VALUES (?, ?, ?)',
        [`voucher_${code}@temp.local`, `User ${code}`, 'user']
      );
      user = { id: result.id };
    }

    await database.run(
      'UPDATE vouchers SET status = ?, used_by_user_id = ?, used_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['used', user.id, voucher.id]
    );

    const expiresAt = new Date(Date.now() + remainingSeconds * 1000);
    
    const sessionResult = await database.run(
      'INSERT INTO sessions (user_id, client_ip, plan_id, voucher_id, expires_at, bytes_quota) VALUES (?, ?, ?, ?, ?, ?)',
      [user.id, clientIP, voucher.plan_id, voucher.id, expiresAt.toISOString(), sessionBytesQuota]
    );

    await database.run(
      'INSERT INTO voucher_usage_history (voucher_id, user_id, client_ip, session_id) VALUES (?, ?, ?, ?)',
      [voucher.id, user.id, clientIP, sessionResult.id]
    );

    // Get the complete session and plan info for authorization
    const session = await database.get(
      `SELECT s.*, p.name as plan_name, p.up_mbps, p.down_mbps, p.bytes_quota
       FROM sessions s 
       JOIN plans p ON s.plan_id = p.id 
       WHERE s.id = ?`,
      [sessionResult.id]
    );

    // CRITICAL: Authorize the session to enable internet access
    const sessionManager = require('../utils/sessionManager');
    await sessionManager.authorizeSession(session, {
      id: voucher.plan_id,
      name: voucher.plan_name,
      up_mbps: voucher.up_mbps,
      down_mbps: voucher.down_mbps
    });

    // Additional logging for auto-authorization debugging
    console.log(`✅ Session authorized for IP ${clientIP}: Plan ${voucher.plan_name}, Expires ${expiresAt}`);

    // CRITICAL: Run comprehensive fix for all existing sessions + current session
    // This ensures all IPs get properly authorized, including fixing IPv6-mapped addresses
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      // Run the fix-existing-sessions script to handle all stuck sessions (silent mode)
      console.log('🔧 Running comprehensive session fix...');
      await execAsync('/opt/hotspot/scripts/fix-existing-sessions.sh --auto');
      console.log('✅ Comprehensive session fix completed');
      
      // Additional backup authorization for current session
      const validitySeconds = Math.floor((expiresAt.getTime() - Date.now()) / 1000);
      if (validitySeconds > 0) {
        // Ensure current session is definitely authorized
        await execAsync(`nft add element inet portal authed { ${clientIP} timeout ${validitySeconds}s }`);
        console.log(`🎯 Current session ${clientIP} definitely authorized (${validitySeconds}s)`);
        
        // Trigger auto-detection service for immediate consistency check
        await execAsync('systemctl is-active wireguard-auto-detect && systemctl kill -s USR1 wireguard-auto-detect || true').catch(() => {});
      }
    } catch (error) {
      console.warn('Comprehensive session fix failed (sessionManager should still handle):', error.message);
    }

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [user.id, 'voucher_redeem', `voucher:${code}`, clientIP]
    );

    const token = generateToken(user.id);

  res.json({
      token,
      session: {
        id: sessionResult.id,
        plan: voucher.plan_name,
        expires_at: expiresAt,
        bytes_quota: planBytesQuota ?? sessionBytesQuota,
        bytes_used: voucherBytesUsed ?? 0,
        session_bytes_used: 0,
        voucher_bytes_used: voucherBytesUsed ?? 0,
        client_ip: clientIP,
        remaining_seconds: remainingSeconds,
        remaining_bytes: sessionBytesQuota ?? null,
        voucher_remaining_bytes: remainingBytes ?? null,
        plan_bytes_quota: planBytesQuota,
        session_bytes_quota: sessionBytesQuota
      }
    });
  } catch (error) {
    console.error('Voucher redeem error:', error);
    res.status(500).json({ error: 'Failed to redeem voucher' });
  }
};

const getUserSession = async (req, res) => {
  try {
    const rawClientIP = getClientIP(req);
    
    // Clean IPv6-mapped IPv4 addresses (::ffff:10.200.0.5 -> 10.200.0.5)
    const clientIP = rawClientIP.replace(/^::ffff:/, '');
    
    const session = await database.get(
      `SELECT s.*, p.name as plan_name, p.up_mbps, p.down_mbps, p.bytes_quota as plan_bytes_quota,
              u.display_name, v.expires_at as voucher_expires_at, v.remaining_seconds, v.remaining_bytes as voucher_remaining_bytes
       FROM sessions s
       JOIN plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       LEFT JOIN vouchers v ON s.voucher_id = v.id
       WHERE s.user_id = ? AND s.client_ip = ? AND s.status = ?
       ORDER BY s.start_at DESC LIMIT 1`,
      [req.user.id, clientIP, 'active']
    );

    if (!session) {
      return res.status(404).json({ error: 'No active session found' });
    }

    // Update session usage with latest bandwidth data before returning
    try {
      const sessionManager = require('../utils/sessionManager');
      await sessionManager.updateSessionUsage(session.id, clientIP);
      
      // Re-fetch session to get updated usage data
      const updatedSession = await database.get(
        `SELECT s.*, p.name as plan_name, p.up_mbps, p.down_mbps, p.bytes_quota as plan_bytes_quota,
                u.display_name, v.expires_at as voucher_expires_at, v.remaining_seconds, v.remaining_bytes as voucher_remaining_bytes
         FROM sessions s
         JOIN plans p ON s.plan_id = p.id
         JOIN users u ON s.user_id = u.id
         LEFT JOIN vouchers v ON s.voucher_id = v.id
         WHERE s.id = ?`,
        [session.id]
      );
      
      if (updatedSession) {
        session.bytes_used = updatedSession.bytes_used;
      }
    } catch (error) {
      console.warn('Could not update session usage:', error.message);
      // Continue with existing session data
    }

    const now = new Date();
    
    // Check if voucher has expired
    if (session.voucher_expires_at && now > new Date(session.voucher_expires_at)) {
      // Voucher has expired - terminate session immediately
      await database.run(
        'UPDATE sessions SET status = ? WHERE id = ?',
        ['expired', session.id]
      );
      
      // Log the voucher expiry
      await database.run(
        'INSERT INTO audit_logs (actor_id, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?)',
        [req.user.id, 'session_expired', `session:${session.id}`, 'Voucher expired', clientIP]
      );

      // Terminate network access
      try {
        const sessionManager = require('../utils/sessionManager');
        await sessionManager.terminateSession(session, 'voucher_expired');
      } catch (error) {
        console.warn('Could not terminate expired voucher session:', error.message);
      }

      return res.status(410).json({ error: 'Your voucher has expired. Please get a new voucher to continue.' });
    }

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

    // Also check voucher expiry for remaining time calculation
    let voucherRemainingTime = null;
    if (session.voucher_expires_at) {
      const voucherExpiresAt = new Date(session.voucher_expires_at);
      voucherRemainingTime = Math.max(0, voucherExpiresAt.getTime() - now.getTime());
    }

    // Use the shorter of session time or voucher time
    const effectiveRemainingTime = voucherRemainingTime !== null ? 
      Math.min(remainingTime, voucherRemainingTime) : remainingTime;

    const responseSession = {
      id: session.id,
      plan: session.plan_name,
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

    res.json({ session: responseSession });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Failed to get session info' });
  }
};

const disconnect = async (req, res) => {
  try {
    const rawClientIP = getClientIP(req);
    
    // Clean IPv6-mapped IPv4 addresses (::ffff:10.200.0.5 -> 10.200.0.5)
    const clientIP = rawClientIP.replace(/^::ffff:/, '');
    const session = await database.get(
      'SELECT * FROM sessions WHERE user_id = ? AND client_ip = ? AND status = ?',
      [req.user.id, clientIP, 'active']
    );

    if (session) {
      const sessionManager = require('../utils/sessionManager');
      await sessionManager.terminateSession(session, 'user_disconnect');
      await database.run(
        'UPDATE sessions SET status = ? WHERE id = ?',
        ['closed', session.id]
      );
    }

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'user_disconnect', 'session', clientIP]
    );

    res.json({ message: 'Disconnected successfully' });
  } catch (error) {
    console.error('Disconnect error:', error);
    res.status(500).json({ error: 'Failed to disconnect' });
  }
};

module.exports = {
  adminLogin,
  redeemVoucher,
  getUserSession,
  disconnect
};

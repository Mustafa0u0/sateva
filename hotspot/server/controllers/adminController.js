const bcrypt = require('bcryptjs');
const database = require('../models/database');
const { generateVoucherCode, generateVoucherQR, generateWireGuardConfig, removeWireGuardPeer } = require('../utils/helpers');
const { generateVoucherPDF, generateBulkVoucherPDF } = require('../utils/pdfGenerator');
const { getClientIP } = require('../middleware/auth');

const createPlan = async (req, res) => {
  try {
    const { name, up_mbps, down_mbps, validity_seconds, bytes_quota, price } = req.body;

    if (!name || !up_mbps || !down_mbps || !validity_seconds) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const result = await database.run(
      'INSERT INTO plans (name, up_mbps, down_mbps, validity_seconds, bytes_quota, price) VALUES (?, ?, ?, ?, ?, ?)',
      [name, up_mbps, down_mbps, validity_seconds, bytes_quota, price || 0]
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'create_plan', 'plan:' + result.id, getClientIP(req)]
    );

    res.json({ id: result.id, message: 'Plan created successfully' });
  } catch (error) {
    console.error('Create plan error:', error);
    res.status(500).json({ error: 'Failed to create plan' });
  }
};

const getPlans = async (req, res) => {
  try {
    const plans = await database.all(
      'SELECT * FROM plans WHERE archived_at IS NULL ORDER BY created_at DESC'
    );
    res.json(plans);
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Failed to get plans' });
  }
};

const createUser = async (req, res) => {
  try {
    const { email, display_name, password } = req.body;

    if (!display_name) {
      return res.status(400).json({ error: 'Display name required' });
    }

    // Check if email already exists (if email provided)
    if (email) {
      const existingUser = await database.get('SELECT id FROM users WHERE email = ?', [email]);
      if (existingUser) {
        return res.status(409).json({ error: 'Email already exists' });
      }
    }

    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const result = await database.run(
      'INSERT INTO users (email, display_name, password_hash, role) VALUES (?, ?, ?, ?)',
      [email, display_name, passwordHash, 'user']
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'create_user', 'user:' + result.id, getClientIP(req)]
    );

    res.json({ id: result.id, message: 'User created successfully' });
  } catch (error) {
    console.error('Create user error:', error);
    
    // Handle specific SQLite constraint errors
    if (error.code === 'SQLITE_CONSTRAINT' && error.message.includes('UNIQUE constraint failed: users.email')) {
      return res.status(409).json({ error: 'Email already exists' });
    }
    
    res.status(500).json({ error: 'Failed to create user' });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await database.all(
      'SELECT id, email, display_name, role, status, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
};

const generateWGConfig = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await database.get('SELECT * FROM users WHERE id = ?', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let peer = await database.get('SELECT * FROM wg_peers WHERE user_id = ?', [userId]);
    
    if (!peer) {
      const wgConfig = await generateWireGuardConfig(user);
      
      const result = await database.run(
        'INSERT INTO wg_peers (user_id, pubkey, privkey_enc, ip_cidr, qr_png_path, conf_path) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, wgConfig.pubkey, wgConfig.privkey, wgConfig.ip_cidr, wgConfig.qr_path, wgConfig.conf_path]
      );

      peer = {
        id: result.id,
        ...wgConfig
      };
    }

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'generate_wg_config', 'user:' + userId, getClientIP(req)]
    );

    res.json({
      peer_id: peer.id,
      config_url: '/api/download/config/' + peer.id,
      qr_url: '/api/download/qr/' + peer.id,
      ip_address: peer.ip_cidr
    });
  } catch (error) {
    console.error('Generate WG config error:', error);
    res.status(500).json({ error: 'Failed to generate WireGuard config' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    // Check if user exists
    const user = await database.get('SELECT * FROM users WHERE id = ? AND role = "user"', [userId]);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Prevent deletion of admin users
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'Cannot delete admin users' });
    }

    // Get associated WireGuard peer
    const peer = await database.get('SELECT * FROM wg_peers WHERE user_id = ?', [userId]);
    
    // Terminate any active sessions
    const activeSessions = await database.all('SELECT * FROM sessions WHERE user_id = ? AND status = "active"', [userId]);
    
    for (const session of activeSessions) {
      // Remove from network controls
      try {
        const sessionManager = require('../utils/sessionManager');
        await sessionManager.terminateSession(session, 'user_deleted');
      } catch (error) {
        console.warn('Could not terminate session:', error.message);
      }
    }

    // Close all user sessions
    await database.run('UPDATE sessions SET status = "closed" WHERE user_id = ?', [userId]);
    
    // Remove WireGuard peer if exists
    if (peer) {
      try {
        await removeWireGuardPeer(peer.pubkey);
      } catch (error) {
        console.warn('Could not remove WireGuard peer:', error.message);
      }
      
      // Delete peer record
      await database.run('DELETE FROM wg_peers WHERE user_id = ?', [userId]);
    }

    // Mark vouchers used by this user as disabled
    await database.run('UPDATE vouchers SET status = "disabled" WHERE used_by_user_id = ?', [userId]);

    // Delete the user
    await database.run('DELETE FROM users WHERE id = ?', [userId]);

    // Log the action
    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'delete_user', 'user:' + userId, 'Deleted user: ' + user.email, getClientIP(req)]
    );

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};

const createVouchers = async (req, res) => {
  try {
    const { plan_id, count = 1, expires_at } = req.body;

    if (!plan_id) {
      return res.status(400).json({ error: 'Plan ID required' });
    }

    const plan = await database.get(
      'SELECT * FROM plans WHERE id = ? AND archived_at IS NULL',
      [plan_id]
    );
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const vouchers = [];
    for (let i = 0; i < count; i++) {
      const code = generateVoucherCode();
      const qrPath = await generateVoucherQR(code);
      const result = await database.run(
        'INSERT INTO vouchers (code, plan_id, expires_at, qr_path) VALUES (?, ?, ?, ?)',
        [code, plan_id, expires_at, qrPath]
      );
      vouchers.push({ id: result.id, code, plan_name: plan.name, qr_path: qrPath });
    }

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'create_vouchers', 'plan:' + plan_id + ', count:' + count, getClientIP(req)]
    );

    res.json({ vouchers, message: count + ' voucher(s) created successfully' });
  } catch (error) {
    console.error('Create vouchers error:', error);
    res.status(500).json({ error: 'Failed to create vouchers' });
  }
};

const getVouchers = async (req, res) => {
  try {
    const vouchers = await database.all(
      `SELECT v.*, p.name as plan_name, u.display_name as used_by_name
       FROM vouchers v
       JOIN plans p ON v.plan_id = p.id
       LEFT JOIN users u ON v.used_by_user_id = u.id
       ORDER BY v.created_at DESC`
    );
    res.json(vouchers);
  } catch (error) {
    console.error('Get vouchers error:', error);
    res.status(500).json({ error: 'Failed to get vouchers' });
  }
};

const getSessions = async (req, res) => {
  try {
    const sessions = await database.all(
      `SELECT s.*, p.name as plan_name, u.display_name as user_name
       FROM sessions s
       JOIN plans p ON s.plan_id = p.id
       JOIN users u ON s.user_id = u.id
       ORDER BY s.start_at DESC`
    );
    res.json(sessions);
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ error: 'Failed to get sessions' });
  }
};

const kickUser = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await database.get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    await database.run(
      'UPDATE sessions SET status = ? WHERE id = ?',
      ['closed', sessionId]
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'kick_user', 'session:' + sessionId, getClientIP(req)]
    );

    res.json({ message: 'User kicked successfully' });
  } catch (error) {
    console.error('Kick user error:', error);
    res.status(500).json({ error: 'Failed to kick user' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const logs = await database.all(
      `SELECT a.*, u.display_name as actor_name
       FROM audit_logs a
       LEFT JOIN users u ON a.actor_id = u.id
       ORDER BY a.created_at DESC
       LIMIT 1000`
    );
    res.json(logs);
  } catch (error) {
    console.error('Get audit logs error:', error);
    res.status(500).json({ error: 'Failed to get audit logs' });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const stats = await Promise.all([
      // Count WireGuard peers instead of users with role = "user"
      database.get('SELECT COUNT(*) as total FROM wg_peers WHERE status = "active"'),
      database.get('SELECT COUNT(*) as total FROM sessions WHERE status = "active"'),
      database.get('SELECT COUNT(*) as total FROM vouchers WHERE status = "unused"'),
      database.get('SELECT COUNT(*) as total FROM plans WHERE archived_at IS NULL'),
      database.all(`
        SELECT DATE(start_at) as date, COUNT(*) as sessions 
        FROM sessions 
        WHERE start_at >= DATE('now', '-7 days')
        GROUP BY DATE(start_at)
        ORDER BY date
      `),
      // Additional useful stats
      database.get('SELECT COUNT(*) as total FROM vouchers WHERE status = "used"'),
      database.get('SELECT COUNT(*) as total FROM sessions WHERE status = "expired"'),
      database.get('SELECT SUM(bytes_used) as total_bytes FROM sessions WHERE status IN ("active", "expired")')
    ]);

    res.json({
      total_users: stats[0].total || 0,
      active_sessions: stats[1].total || 0,
      unused_vouchers: stats[2].total || 0,
      total_plans: stats[3].total || 0,
      daily_sessions: stats[4] || [],
      used_vouchers: stats[5]?.total || 0,
      expired_sessions: stats[6]?.total || 0,
      total_bandwidth_used: stats[7]?.total_bytes || 0
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to get dashboard statistics' });
  }
};

const updatePlan = async (req, res) => {
  try {
    const { planId } = req.params;
    const { name, up_mbps, down_mbps, validity_seconds, bytes_quota, price } = req.body;

    if (!name || !up_mbps || !down_mbps || !validity_seconds) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if plan exists
    const plan = await database.get('SELECT * FROM plans WHERE id = ? AND archived_at IS NULL', [planId]);
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    await database.run(
      'UPDATE plans SET name = ?, up_mbps = ?, down_mbps = ?, validity_seconds = ?, bytes_quota = ?, price = ? WHERE id = ?',
      [name, up_mbps, down_mbps, validity_seconds, bytes_quota, price || 0, planId]
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'update_plan', 'plan:' + planId, getClientIP(req)]
    );

    res.json({ message: 'Plan updated successfully' });
  } catch (error) {
    console.error('Update plan error:', error);
    res.status(500).json({ error: 'Failed to update plan' });
  }
};

const deletePlan = async (req, res) => {
  try {
    const { planId } = req.params;

    // Check if plan exists
    const plan = await database.get('SELECT * FROM plans WHERE id = ? AND archived_at IS NULL', [planId]);
    if (!plan) {
      return res.status(404).json({ error: 'Plan not found' });
    }

    const vouchersLinked = await database.get(
      'SELECT COUNT(*) as count FROM vouchers WHERE plan_id = ?',
      [planId]
    );
    const sessionsLinked = await database.get(
      'SELECT COUNT(*) as count FROM sessions WHERE plan_id = ?',
      [planId]
    );
    const hasHistory = (vouchersLinked?.count || 0) > 0 || (sessionsLinked?.count || 0) > 0;

    if (hasHistory) {
      await database.run(
        'UPDATE plans SET archived_at = CURRENT_TIMESTAMP WHERE id = ?',
        [planId]
      );

      await database.run(
        'INSERT INTO audit_logs (actor_id, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?)',
        [
          req.user.id,
          'archive_plan',
          'plan:' + planId,
          'Archived plan with linked vouchers or sessions: ' + plan.name,
          getClientIP(req)
        ]
      );

      return res.json({
        archived: true,
        message: 'Plan archived successfully'
      });
    }

    await database.run('DELETE FROM plans WHERE id = ?', [planId]);

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'delete_plan', 'plan:' + planId, 'Deleted plan: ' + plan.name, getClientIP(req)]
    );

    res.json({ message: 'Plan deleted successfully' });
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({ error: 'Failed to delete plan' });
  }
};

const deleteVoucher = async (req, res) => {
  try {
    const { voucherId } = req.params;

    // Check if voucher exists
    const voucher = await database.get('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    if (!voucher) {
      return res.status(404).json({ error: 'Voucher not found' });
    }

    // Actually delete from database
    await database.run('DELETE FROM vouchers WHERE id = ?', [voucherId]);

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, details, ip_address) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, 'delete_voucher', 'voucher:' + voucherId, 'Deleted voucher: ' + voucher.code, getClientIP(req)]
    );

    res.json({ message: 'Voucher deleted successfully' });
  } catch (error) {
    console.error('Delete voucher error:', error);
    res.status(500).json({ error: 'Failed to delete voucher' });
  }
};

// =====================================================
// WIREGUARD PEERS MANAGEMENT (replaces user management)
// =====================================================

const createWGPeer = async (req, res) => {
  try {
    const { name, description, count = 1 } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Peer name required' });
    }

    // Validate count
    const peerCount = parseInt(count);
    if (peerCount < 1 || peerCount > 50) {
      return res.status(400).json({ error: 'Count must be between 1 and 50' });
    }

    const createdPeers = [];
    
    // Create multiple peers
    for (let i = 0; i < peerCount; i++) {
      const peerName = peerCount > 1 ? name + ' #' + (i + 1) : name;
      const peerDescription = peerCount > 1 ? (description || '') + ' (' + (i + 1) + ' of ' + peerCount + ')' : description || '';
      
      let retryCount = 0;
      const maxRetries = 3;
      let result;
      
      while (retryCount < maxRetries) {
        try {
          // Generate WireGuard configuration
          const wgConfig = await generateWireGuardConfig({ 
            id: 'peer_' + Date.now() + '' + i + '' + retryCount, 
            display_name: peerName 
          });

          // Create peer record using correct column names
          result = await database.run(
            'INSERT INTO wg_peers (name, description, pubkey, privkey_enc, ip_cidr, conf_path, qr_png_path, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [peerName, peerDescription, wgConfig.pubkey, wgConfig.privkey, wgConfig.ip_cidr, wgConfig.conf_path, wgConfig.qr_path, 'active']
          );
          
          // If we get here, the insertion was successful
          createdPeers.push({
            id: result.id,
            name: peerName,
            description: peerDescription,
            ip_cidr: wgConfig.ip_cidr,
            pubkey: wgConfig.pubkey,
            status: 'active',
            created_at: new Date().toISOString()
          });
          break; // Exit retry loop on success
          
        } catch (error) {
          if (error.code === 'SQLITE_CONSTRAINT' && error.message.includes('UNIQUE constraint failed: wg_peers.ip_cidr')) {
            retryCount++;
            console.warn('IP collision detected for peer ' + (i + 1) + ', retrying (' + retryCount + '/' + maxRetries + ')...');
            if (retryCount >= maxRetries) {
              throw new Error('Failed to allocate unique IP after ' + maxRetries + ' attempts for peer: ' + peerName);
            }
            // Add small delay before retry
            await new Promise(resolve => setTimeout(resolve, 100));
          } else {
            // Re-throw non-constraint errors immediately
            throw error;
          }
        }
      }

      // Small delay between creations to ensure unique IDs
      if (i < peerCount - 1) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'create_wg_peers', 'bulk:' + peerCount + ' peers', getClientIP(req)]
    );

    res.json({ 
      peers: createdPeers,
      count: peerCount,
      message: peerCount + ' WireGuard peer(s) created successfully' 
    });
  } catch (error) {
    console.error('Create WG peer error:', error);
    res.status(500).json({ error: 'Failed to create WireGuard peer(s)' });
  }
};

const getWGPeers = async (req, res) => {
  try {
    const peers = await database.all('SELECT * FROM wg_peers WHERE status = ? ORDER BY created_at DESC', ['active']);
    res.json(peers);
  } catch (error) {
    console.error('Get WG peers error:', error);
    res.status(500).json({ error: 'Failed to get WireGuard peers' });
  }
};

const updateWGPeer = async (req, res) => {
  try {
    const { peerId } = req.params;
    const { name, description, status } = req.body;

    const peer = await database.get('SELECT * FROM wg_peers WHERE id = ?', [peerId]);
    if (!peer) {
      return res.status(404).json({ error: 'WireGuard peer not found' });
    }

    await database.run(
      'UPDATE wg_peers SET name = ?, description = ?, status = ? WHERE id = ?',
      [name || peer.name, description || peer.description, status || peer.status, peerId]
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'update_wg_peer', 'peer:' + peerId, getClientIP(req)]
    );

    res.json({ message: 'WireGuard peer updated successfully' });
  } catch (error) {
    console.error('Update WG peer error:', error);
    res.status(500).json({ error: 'Failed to update WireGuard peer' });
  }
};

const deleteWGPeer = async (req, res) => {
  try {
    const { peerId } = req.params;

    const peer = await database.get('SELECT * FROM wg_peers WHERE id = ?', [peerId]);
    if (!peer) {
      return res.status(404).json({ error: 'WireGuard peer not found' });
    }

    // Remove from WireGuard interface (don't let this fail the whole operation)
    if (peer.pubkey) {
      try {
        await removeWireGuardPeer(peer.pubkey);
        console.log('Successfully removed peer ' + peer.pubkey + ' from WireGuard interface');
      } catch (error) {
        console.warn('Warning: Could not remove peer from WireGuard interface: ' + error.message);
        // Continue with database deletion even if WireGuard removal fails
      }
    }

    // Mark as disabled instead of removing (preserve audit trail)
    await database.run('UPDATE wg_peers SET status = ? WHERE id = ?', ['disabled', peerId]);

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'delete_wg_peer', 'peer:' + peerId, getClientIP(req)]
    );

    res.json({ message: 'WireGuard peer deleted successfully' });
  } catch (error) {
    console.error('Delete WG peer error:', error);
    res.status(500).json({ error: 'Failed to delete WireGuard peer' });
  }
};

// =====================================================
// ENHANCED VOUCHER MANAGEMENT
// =====================================================

const updateVoucher = async (req, res) => {
  try {
    const { voucherId } = req.params;
    const { expires_at, status } = req.body;

    const voucher = await database.get('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    if (!voucher) {
      return res.status(404).json({ error: 'Voucher not found' });
    }

    await database.run(
      'UPDATE vouchers SET expires_at = ?, status = ? WHERE id = ?',
      [expires_at || voucher.expires_at, status || voucher.status, voucherId]
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'update_voucher', 'voucher:' + voucherId, getClientIP(req)]
    );

    res.json({ message: 'Voucher updated successfully' });
  } catch (error) {
    console.error('Update voucher error:', error);
    res.status(500).json({ error: 'Failed to update voucher' });
  }
};

const disableVoucher = async (req, res) => {
  try {
    const { voucherId } = req.params;

    const voucher = await database.get('SELECT * FROM vouchers WHERE id = ?', [voucherId]);
    if (!voucher) {
      return res.status(404).json({ error: 'Voucher not found' });
    }

    await database.run('UPDATE vouchers SET status = ? WHERE id = ?', ['disabled', voucherId]);

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'disable_voucher', 'voucher:' + voucherId, getClientIP(req)]
    );

    res.json({ message: 'Voucher disabled successfully' });
  } catch (error) {
    console.error('Disable voucher error:', error);
    res.status(500).json({ error: 'Failed to disable voucher' });
  }
};

// =====================================================
// ENHANCED SESSION MANAGEMENT
// =====================================================

const updateSession = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const { expires_at, bytes_quota, status } = req.body;

    const session = await database.get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    await database.run(
      'UPDATE sessions SET expires_at = ?, bytes_quota = ?, status = ? WHERE id = ?',
      [
        expires_at || session.expires_at,
        bytes_quota !== undefined ? bytes_quota : session.bytes_quota,
        status || session.status,
        sessionId
      ]
    );

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'update_session', 'session:' + sessionId, getClientIP(req)]
    );

    res.json({ message: 'Session updated successfully' });
  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({ error: 'Failed to update session' });
  }
};

const deleteSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await database.get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Terminate the session (remove from nftables, etc.)
    const sessionManager = require('../utils/sessionManager');
    await sessionManager.terminateSession(session, 'admin_deleted');

    // Actually delete from database
    await database.run('DELETE FROM sessions WHERE id = ?', [sessionId]);

    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'delete_session', 'session:' + sessionId, getClientIP(req)]
    );

    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Delete session error:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
};

// =====================================================
// PDF GENERATION
// =====================================================

async function generateVouchersPDF(req, res) {
  try {
    const { voucherIds, planId, hotelName } = req.body;

    if (!voucherIds || !Array.isArray(voucherIds) || voucherIds.length === 0) {
      return res.status(400).json({ error: 'Voucher IDs array is required' });
    }

    // Get vouchers
    const placeholders = voucherIds.map(() => '?').join(',');
    const vouchers = await database.all(
      `SELECT v.*, p.name as plan_name, p.up_mbps, p.down_mbps 
       FROM vouchers v 
       LEFT JOIN plans p ON v.plan_id = p.id 
       WHERE v.id IN (${placeholders})`,
      voucherIds
    );

    if (vouchers.length === 0) {
      return res.status(404).json({ error: 'No vouchers found' });
    }

    // Get all plans for reference
    const plans = await database.all('SELECT * FROM plans');
    
    // Get the primary plan details (use the first voucher's plan)
    const primaryPlan = plans.find(p => p.id === vouchers[0].plan_id) || {
      name: 'VPN Plan',
      up_mbps: 'N/A',
      down_mbps: 'N/A'
    };

    // Generate PDF
    const pdfBuffer = await generateVoucherPDF(vouchers, primaryPlan, hotelName || 'VPN Portal');

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="vouchers-' + Date.now() + '.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);

    // Log the action
    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'generate_vouchers_pdf', 'vouchers:' + voucherIds.length, getClientIP(req)]
    );

    res.send(pdfBuffer);

  } catch (error) {
    console.error('Generate vouchers PDF error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

async function generateAllVouchersPDF(req, res) {
  try {
    const { planId, status, hotelName } = req.query;

    // Build query based on filters
    let query = `
      SELECT v.*, p.name as plan_name, p.up_mbps, p.down_mbps 
      FROM vouchers v 
      LEFT JOIN plans p ON v.plan_id = p.id 
      WHERE 1=1
    `;
    const params = [];

    if (planId) {
      query += ' AND v.plan_id = ?';
      params.push(planId);
    }

    if (status) {
      query += ' AND v.status = ?';
      params.push(status);
    }

    query += ' ORDER BY v.plan_id, v.created_at DESC';

    const vouchers = await database.all(query, params);

    if (vouchers.length === 0) {
      return res.status(404).json({ error: 'No vouchers found matching criteria' });
    }

    // Get all plans
    const plans = await database.all('SELECT * FROM plans');

    // Generate PDF
    const pdfBuffer = await generateBulkVoucherPDF(vouchers, plans, hotelName || 'VPN Portal');

    // Set response headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="all-vouchers-' + Date.now() + '.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);

    // Log the action
    await database.run(
      'INSERT INTO audit_logs (actor_id, action, target, ip_address) VALUES (?, ?, ?, ?)',
      [req.user.id, 'generate_all_vouchers_pdf', 'vouchers:' + vouchers.length, getClientIP(req)]
    );

    res.send(pdfBuffer);

  } catch (error) {
    console.error('Generate all vouchers PDF error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
}

module.exports = {
  createPlan,
  getPlans,
  updatePlan,
  deletePlan,
  createUser,
  getUsers,
  deleteUser,
  generateWGConfig,
  createVouchers,
  getVouchers,
  updateVoucher,
  deleteVoucher,
  disableVoucher,
  getSessions,
  updateSession,
  deleteSession,
  kickUser,
  getAuditLogs,
  getDashboardStats,
  // New WireGuard peer functions
  createWGPeer,
  getWGPeers,
  updateWGPeer,
  deleteWGPeer,
  // PDF generation functions
  generateVouchersPDF,
  generateAllVouchersPDF
};

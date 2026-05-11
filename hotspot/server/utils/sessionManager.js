const cron = require('node-cron');
const database = require('../models/database');
const { 
  removeFromNftablesSet, 
  removeTrafficControl, 
  removeWireGuardPeer,
  addToNftablesSet,
  addTrafficControl
} = require('./helpers');

class SessionManager {
  constructor() {
    this.isRunning = false;
    this.tcStatsUnavailableLogged = false;
  }

  start() {
    if (this.isRunning) return;
    
    console.log('Starting session manager...');
    this.isRunning = true;

    cron.schedule('*/30 * * * * *', async () => {
      await this.checkExpiredSessions();
      await this.updateBandwidthUsage();
    });

    console.log('Session manager started - checking every 30 seconds');
  }

  async checkExpiredSessions() {
    try {
      // Check time-expired sessions
      const expiredSessions = await database.all(
        `SELECT s.*, p.up_mbps, p.down_mbps, p.bytes_quota 
         FROM sessions s 
         JOIN plans p ON s.plan_id = p.id 
         WHERE s.status = 'active' AND s.expires_at <= datetime('now')`
      );

      for (const session of expiredSessions) {
        await this.terminateSession(session, 'time_expired');
        console.log(`Time-expired session ${session.id} for IP ${session.client_ip}`);
      }

      // Check quota-exceeded sessions
      const quotaExceededSessions = await database.all(
        `SELECT s.*, p.up_mbps, p.down_mbps,
                COALESCE(s.bytes_quota, p.bytes_quota) AS effective_bytes_quota 
         FROM sessions s 
         JOIN plans p ON s.plan_id = p.id 
         WHERE s.status = 'active' 
         AND COALESCE(s.bytes_quota, p.bytes_quota) IS NOT NULL 
         AND s.bytes_used >= COALESCE(s.bytes_quota, p.bytes_quota)`
      );

      for (const session of quotaExceededSessions) {
        await this.terminateSession(session, 'quota_exceeded');
        console.log(`Quota-exceeded session ${session.id} for IP ${session.client_ip} (${session.bytes_used}/${session.effective_bytes_quota} bytes)`);
      }

      // Check voucher-expired sessions (vouchers that have expired after session was created)
      const voucherExpiredSessions = await database.all(
        `SELECT s.*, p.up_mbps, p.down_mbps, p.bytes_quota, v.expires_at as voucher_expires_at
         FROM sessions s 
         JOIN plans p ON s.plan_id = p.id 
         JOIN vouchers v ON s.user_id = v.used_by_user_id AND v.status = 'used'
         WHERE s.status = 'active' 
         AND v.expires_at IS NOT NULL 
         AND v.expires_at <= datetime('now')`
      );

      for (const session of voucherExpiredSessions) {
        await this.terminateSession(session, 'voucher_expired');
        console.log(`Voucher-expired session ${session.id} for IP ${session.client_ip} (voucher expired: ${session.voucher_expires_at})`);
      }

      // Update database status
      if (expiredSessions.length > 0) {
        await database.run(
          'UPDATE sessions SET status = ? WHERE status = ? AND expires_at <= datetime("now")',
          ['expired', 'active']
        );
      }
      
      if (quotaExceededSessions.length > 0) {
        const quotaSessionIds = quotaExceededSessions.map(s => s.id).join(',');
        await database.run(
          `UPDATE sessions SET status = 'expired' WHERE id IN (${quotaSessionIds})`
        );
      }

      if (voucherExpiredSessions.length > 0) {
        const voucherSessionIds = voucherExpiredSessions.map(s => s.id).join(',');
        await database.run(
          `UPDATE sessions SET status = 'expired' WHERE id IN (${voucherSessionIds})`
        );
      }
    } catch (error) {
      console.error('Error checking expired sessions:', error);
    }
  }

  async updateBandwidthUsage() {
    try {
      const activeSessions = await database.all(
        `SELECT s.*, COALESCE(s.bytes_quota, p.bytes_quota) AS effective_bytes_quota 
         FROM sessions s 
         JOIN plans p ON s.plan_id = p.id 
         WHERE s.status = "active"`
      );

      for (const session of activeSessions) {
        const currentBytes = await this.getBandwidthUsage(session.client_ip);
        if (currentBytes > session.bytes_used) {
          const newBytesUsed = currentBytes;
          await database.run(
            'UPDATE sessions SET bytes_used = ? WHERE id = ?',
            [newBytesUsed, session.id]
          );
          
          // Check if quota is exceeded
          const sessionBytesQuota = session.effective_bytes_quota;
          if (sessionBytesQuota && newBytesUsed >= sessionBytesQuota) {
            console.log(`Session ${session.id} exceeded quota: ${newBytesUsed}/${sessionBytesQuota} bytes`);
            await this.terminateSession(session, 'quota_exceeded');
            await database.run(
              'UPDATE sessions SET status = ? WHERE id = ?',
              ['expired', session.id]
            );
          }
        }
      }
    } catch (error) {
      console.error('Error updating bandwidth usage:', error);
    }
  }

  async updateSessionUsage(sessionId, clientIP) {
    try {
      const cleanIP = clientIP.split('/')[0];
      const sessionRow = await database.get(
        'SELECT wg_rx_start, wg_tx_start FROM sessions WHERE id = ?',
        [sessionId]
      );

      const peerStats = await this.getWireGuardPeerStats(cleanIP);
      if (peerStats) {
        if (sessionRow?.wg_rx_start == null || sessionRow?.wg_tx_start == null) {
          await database.run(
            'UPDATE sessions SET wg_rx_start = ?, wg_tx_start = ? WHERE id = ?',
            [peerStats.rx, peerStats.tx, sessionId]
          );
        } else {
          const baseline = (sessionRow.wg_rx_start || 0) + (sessionRow.wg_tx_start || 0);
          const current = (peerStats.rx || 0) + (peerStats.tx || 0);
          if (current >= baseline) {
            const bytes = current - baseline;
            await database.run(
              'UPDATE sessions SET bytes_used = ? WHERE id = ?',
              [bytes, sessionId]
            );
            return bytes;
          }
        }
      }

      const bytes = await this.getBandwidthUsage(cleanIP);
      if (bytes > 0) {
        await database.run(
          'UPDATE sessions SET bytes_used = ? WHERE id = ?',
          [bytes, sessionId]
        );
        return bytes;
      }

    } catch (error) {
      console.warn(`Unable to refresh bandwidth usage for session ${sessionId}:`, error.message);
    }
    return null;
  }

  async getBandwidthUsage(clientIP) {
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      const cleanIP = clientIP.split('/')[0].replace(/^::ffff:/, '');
      
      // Method 1: Get usage from iptables accounting (most accurate) - improved
      try {
        const { stdout } = await execAsync(`iptables -L FORWARD -n -v -x 2>/dev/null | grep "${cleanIP}" || true`);
        if (stdout && stdout.trim()) {
          const lines = stdout.trim().split('\n');
          
          let totalBytes = 0;
          for (const line of lines) {
            // Match iptables output format: packets bytes target prot opt in out source destination
            const match = line.match(/^\s*(\d+)\s+(\d+)\s+/);
            if (match) {
              const bytes = parseInt(match[2]);
              totalBytes += bytes;
            }
          }
          
          if (totalBytes > 0) {
            console.log(`Bandwidth usage for ${cleanIP}: ${totalBytes} bytes (iptables)`);
            return totalBytes;
          }
        }
      } catch (error) {
        // Don't log iptables errors as warnings since they're expected when no rules exist
      }
      
      // Method 2: Use nftables counters with better parsing
      try {
        const tableName = process.env.NFTABLES_TABLE || 'portal';
        const { stdout } = await execAsync(`nft -a list table inet ${tableName} 2>/dev/null || true`);
        
        if (stdout && stdout.trim()) {
          // Look for rules that match our IP and have byte counters
          const lines = stdout.split('\n');
          let totalBytes = 0;
          
          for (const line of lines) {
            if (line.includes(cleanIP) && line.includes('bytes')) {
              const bytesMatch = line.match(/bytes (\d+)/);
              if (bytesMatch) {
                totalBytes += parseInt(bytesMatch[1]);
              }
            }
          }
          
          if (totalBytes > 0) {
            console.log(`Bandwidth usage for ${cleanIP}: ${totalBytes} bytes (nftables)`);
            return totalBytes;
          }
        }
      } catch (error) {
        // Don't log nftables errors as warnings since table might not exist yet
      }
      
      // Method 3: TC statistics with IP-specific lookup
      try {
        const { stdout: tcStats } = await execAsync(`tc -s filter show dev wg0`);
        const lines = tcStats.split('\n');
        
        let totalBytes = 0;
        let inRelevantFilter = false;
        
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          
          // Check if this filter matches our IP
          if (line.includes(`match ${cleanIP}/32`)) {
            inRelevantFilter = true;
          } else if (line.startsWith('filter ')) {
            inRelevantFilter = false;
          }
          
          // If we're in a relevant filter, look for byte counts
          if (inRelevantFilter && line.includes('Sent') && line.includes('bytes')) {
            const bytesMatch = line.match(/Sent (\d+) bytes/);
            if (bytesMatch) {
              totalBytes += parseInt(bytesMatch[1]);
            }
          }
        }
        
        if (totalBytes > 0) {
          console.log(`Bandwidth usage for ${cleanIP}: ${totalBytes} bytes (tc)`);
          return totalBytes;
        }
      } catch (error) {
        const message = error?.message || '';
        if (message.includes('tc: command not found') || message.includes('tc ') && message.includes('not found')) {
          if (!this.tcStatsUnavailableLogged) {
            console.warn('TC statistics unavailable on this machine; skipping tc-based bandwidth checks.');
            this.tcStatsUnavailableLogged = true;
          }
        } else {
          console.warn(`TC method failed for ${cleanIP}:`, message);
        }
      }

      // Method 4: WireGuard dump (per peer transfer)
      try {
        const wgInterface = process.env.WG_INTERFACE || 'wg0';
        const { stdout } = await execAsync(`wg show ${wgInterface} dump 2>/dev/null || true`);
        if (stdout && stdout.trim()) {
          const lines = stdout.trim().split('\n');
          for (const line of lines) {
            if (!line || line.startsWith('interface')) continue;
            const parts = line.split('\t');
            if (parts[0] !== 'peer') continue;
            const allowedIps = parts[3] || '';
            if (allowedIps.split(',').some(ip => ip.trim().startsWith(cleanIP))) {
              const rx = parseInt(parts[5], 10) || 0;
              const tx = parseInt(parts[6], 10) || 0;
              const totalBytes = rx + tx;
              if (totalBytes > 0) {
                console.log(`Bandwidth usage for ${cleanIP}: ${totalBytes} bytes (wireguard)`);
                return totalBytes;
              }
            }
          }
        }
      } catch (error) {
        console.warn(`WireGuard stats failed for ${cleanIP}:`, error.message);
      }
      
      return 0;
    } catch (error) {
      console.warn(`Could not get bandwidth usage for ${clientIP}:`, error.message);
      return 0;
    }
  }

  async getWireGuardPeerStats(clientIP) {
    try {
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      const cleanIP = clientIP.split('/')[0].replace(/^::ffff:/, '');
      const interfaceName = process.env.WG_INTERFACE || 'wg0';
      const { stdout } = await execAsync(`wg show ${interfaceName} dump 2>/dev/null || true`);
      if (!stdout || !stdout.trim()) return null;

      const lines = stdout.trim().split('\n');
      for (const line of lines) {
        if (line.startsWith('interface')) continue;
        const parts = line.split('\t');
        if (parts.length < 7) continue;
        const allowedIps = parts[3] || '';
        const matchesIp = allowedIps.split(',').some(ip => ip.trim().startsWith(cleanIP));
        if (!matchesIp) continue;

        const rx = parseInt(parts[5], 10);
        const tx = parseInt(parts[6], 10);
        if (!isNaN(rx) && !isNaN(tx)) {
          return { rx, tx };
        }
      }

      return null;
    } catch (error) {
      console.warn(`WireGuard stats failed for ${clientIP}:`, error.message);
      return null;
    }
  }

  async settleVoucherUsage(session) {
    try {
      if (!session || !session.id) return;

      const now = new Date();
      const startedAt = session.start_at ? new Date(session.start_at) : now;
      const rawSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
      const bytesUsed = session.bytes_used || 0;

      let voucherUsage = await database.get(
        `SELECT vuh.id, vuh.voucher_id, vuh.used_seconds, vuh.used_bytes,
               v.remaining_seconds, v.remaining_bytes, v.plan_id,
               p.validity_seconds, p.bytes_quota
         FROM voucher_usage_history vuh
         JOIN vouchers v ON v.id = vuh.voucher_id
         JOIN plans p ON v.plan_id = p.id
         WHERE vuh.session_id = ?`,
        [session.id]
      );

      const voucherId = voucherUsage?.voucher_id || session.voucher_id;
      if (!voucherId) return;

      let voucherRow = null;
      if (!voucherUsage) {
        voucherRow = await database.get(
          'SELECT remaining_seconds, remaining_bytes, plan_id FROM vouchers WHERE id = ?',
          [voucherId]
        );
        if (!voucherRow) return;
        voucherUsage = {
          voucher_id: voucherId,
          remaining_seconds: voucherRow.remaining_seconds,
          remaining_bytes: voucherRow.remaining_bytes,
          plan_id: voucherRow.plan_id
        };
      }

      const planId = voucherUsage.plan_id || voucherRow?.plan_id || session.plan_id;
      const planRow = await database.get(
        'SELECT validity_seconds, bytes_quota FROM plans WHERE id = ?',
        [planId]
      );

      const effectiveRemainingSeconds = voucherUsage.remaining_seconds ??
        voucherRow?.remaining_seconds ??
        planRow?.validity_seconds ??
        rawSeconds;

      const effectiveRemainingBytes = voucherUsage.remaining_bytes ??
        voucherRow?.remaining_bytes ??
        session.bytes_quota ??
        planRow?.bytes_quota ??
        null;

      const secondsToDeduct = Math.min(rawSeconds, effectiveRemainingSeconds);
      const bytesToDeduct = effectiveRemainingBytes != null
        ? Math.min(bytesUsed, effectiveRemainingBytes)
        : 0;

      if (voucherUsage.id) {
        await database.run(
          'UPDATE voucher_usage_history SET used_seconds = ?, used_bytes = ?, ended_at = CURRENT_TIMESTAMP WHERE id = ?',
          [secondsToDeduct, bytesUsed, voucherUsage.id]
        );
      } else {
        await database.run(
          'INSERT INTO voucher_usage_history (voucher_id, user_id, client_ip, session_id, used_seconds, used_bytes, ended_at) VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
          [voucherId, session.user_id, session.client_ip, session.id, secondsToDeduct, bytesUsed]
        );
      }

      await database.run(
        `UPDATE vouchers 
         SET remaining_seconds = MAX(0, COALESCE(remaining_seconds, ?) - ?) 
         WHERE id = ?`,
        [effectiveRemainingSeconds, secondsToDeduct, voucherId]
      );

      if (effectiveRemainingBytes != null) {
        await database.run(
          `UPDATE vouchers 
           SET remaining_bytes = MAX(0, COALESCE(remaining_bytes, ?) - ?) 
           WHERE id = ?`,
          [effectiveRemainingBytes, bytesToDeduct, voucherId]
        );
      }

      await database.run(
        `UPDATE vouchers
         SET status = CASE
             WHEN COALESCE(remaining_seconds, 0) <= 0
               OR COALESCE(remaining_bytes, 0) <= 0 THEN 'disabled'
             ELSE status
           END
         WHERE id = ?`,
        [voucherId]
      );
    } catch (error) {
      console.error('Error settling voucher usage:', error);
    }
  }

  async authorizeSession(session, plan) {
    try {
      const validitySeconds = Math.floor((new Date(session.expires_at) - new Date()) / 1000);
      const clientIP = session.client_ip.split('/')[0];
      
      if (validitySeconds <= 0) {
        console.warn(`Session ${session.id} has expired, not authorizing`);
        return;
      }
      
      // Remove from portal-only access first
      try {
        const tableName = process.env.NFTABLES_TABLE || 'portal';
        const { exec } = require('child_process');
        const { promisify } = require('util');
        const execAsync = promisify(exec);
        
        await execAsync(`nft delete element inet ${tableName} portal_users { ${clientIP} } 2>/dev/null || true`);
        console.log(`Removed ${clientIP} from portal-only access`);
      } catch (error) {
        console.warn('Warning: Could not remove from portal-only access:', error.message);
      }
      
      // Grant full internet access
      await addToNftablesSet(clientIP, validitySeconds);
      
      // Apply full-speed traffic control
      await addTrafficControl(
        clientIP, 
        plan.id, 
        plan.up_mbps, 
        plan.down_mbps
      );

      try {
        await this.updateSessionUsage(session.id, clientIP);
      } catch (error) {
        console.warn('Warning: could not capture initial usage baseline:', error.message);
      }

      await database.run(
        'INSERT INTO audit_logs (actor_id, action, target, details) VALUES (?, ?, ?, ?)',
        [session.user_id, 'session_authorized', `session:${session.id}`, `Upgraded from portal-only to full access - IP: ${session.client_ip}, Plan: ${plan.name}`]
      );

      console.log(`✅ UPGRADED: ${clientIP} from portal-only to full internet access (${plan.name})`);
    } catch (error) {
      console.error('Error authorizing session:', error);
      throw error;
    }
  }

  async terminateSession(session, reason = 'expired') {
    try {
      const clientIP = session.client_ip.split('/')[0];
      
      // Refresh usage snapshot before tearing down
      try {
        await this.updateSessionUsage(session.id, clientIP);
        const refreshed = await database.get('SELECT * FROM sessions WHERE id = ?', [session.id]);
        if (refreshed) {
          session = { ...session, ...refreshed };
        }
      } catch (error) {
        console.warn('Warning: could not refresh session usage before termination:', error.message);
      }
      
      // Remove from full internet access
      await removeFromNftablesSet(clientIP);
      await removeTrafficControl(clientIP, session.plan_id);
      
      // Revert to portal-only access (instead of completely cutting off)
      try {
        const { revertToPortalOnlyAccess } = require('./helpers');
        await revertToPortalOnlyAccess(clientIP);
        console.log(`Reverted ${clientIP} to portal-only access after session termination`);
      } catch (error) {
        console.warn('Warning: Could not revert to portal-only access:', error.message);
      }

      await database.run(
        'INSERT INTO audit_logs (action, target, details) VALUES (?, ?, ?)',
        ['session_terminated', `session:${session.id}`, `IP: ${session.client_ip}, Reason: ${reason}, Reverted to portal-only`]
      );

      await this.settleVoucherUsage(session);

      console.log(`Terminated session ${session.id} for IP ${session.client_ip} (reason: ${reason}) - reverted to portal-only`);
    } catch (error) {
      console.error('Error terminating session:', error);
    }
  }

  async kickSession(sessionId, adminId) {
    try {
      const session = await database.get(
        'SELECT * FROM sessions WHERE id = ? AND status = ?',
        [sessionId, 'active']
      );

      if (!session) {
        throw new Error('Active session not found');
      }

      await this.terminateSession(session, 'admin_kicked');

      await database.run(
        'UPDATE sessions SET status = ? WHERE id = ?',
        ['closed', sessionId]
      );

      await database.run(
        'INSERT INTO audit_logs (actor_id, action, target, details) VALUES (?, ?, ?, ?)',
        [adminId, 'session_kicked', `session:${sessionId}`, `IP: ${session.client_ip}`]
      );

      console.log(`Admin ${adminId} kicked session ${sessionId}`);
    } catch (error) {
      console.error('Error kicking session:', error);
      throw error;
    }
  }

  async getActiveSessionsCount() {
    try {
      const result = await database.get(
        'SELECT COUNT(*) as count FROM sessions WHERE status = "active"'
      );
      return result.count;
    } catch (error) {
      console.error('Error getting active sessions count:', error);
      return 0;
    }
  }

  stop() {
    this.isRunning = false;
    console.log('Session manager stopped');
  }
}

module.exports = new SessionManager();

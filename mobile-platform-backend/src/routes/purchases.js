const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const hotspotClient = require('../services/hotspotClient');
const { v4: uuid } = require('uuid');

const router = express.Router();

router.use(requireAuth);

const buildWireGuardDeepLink = (configContent) =>
  `wireguard://import?config=${encodeURIComponent(configContent)}`;

router.get('/', async (req, res) => {
  try {
    const purchases = await db.all(
      `SELECT o.*, p.name as package_name, p.code as package_code, p.up_mbps, p.down_mbps, p.validity_seconds,
              v.voucher_code, v.status as voucher_status, d.external_device_id, d.wireguard_ip_cidr
       FROM orders o
       JOIN packages p ON o.package_id = p.id
       JOIN devices d ON o.device_id = d.id
       LEFT JOIN vouchers v ON v.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [req.auth.user.id]
    );

    res.json({ purchases });
  } catch (error) {
    console.error('List purchases error:', error);
    res.status(500).json({ error: 'Failed to load purchases' });
  }
});

router.post('/:orderId/vpn-profile', async (req, res) => {
  try {
    const order = await db.get(
      'SELECT o.*, p.name as package_name FROM orders o JOIN packages p ON p.id = o.package_id WHERE o.id = ? AND o.user_id = ?',
      [req.params.orderId, req.auth.user.id]
    );

    if (!order) {
      return res.status(404).json({ error: 'Purchase not found' });
    }

    if (order.status !== 'captured' && order.status !== 'activated') {
      return res.status(409).json({ error: 'Purchase must be captured before VPN configuration' });
    }

    let profile = await db.get('SELECT * FROM vpn_profiles WHERE device_id = ?', [req.auth.device.id]);
    if (!profile) {
      const peerResponse = await hotspotClient.createWireGuardPeer({
        name: `${req.auth.user.full_name} ${req.auth.device.platform}`.trim(),
        description: `Mobile device ${req.auth.device.model}`,
        external_user_id: req.auth.user.id,
        external_device_id: req.auth.device.external_device_id
      });

      const peer = peerResponse.peer;
      const profileId = uuid();

      await db.run(
        `INSERT INTO vpn_profiles
         (id, user_id, device_id, hotspot_peer_id, hotspot_peer_name, public_key, ip_cidr, config_content, qr_path, conf_path)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          profileId,
          req.auth.user.id,
          req.auth.device.id,
          peer.id,
          peer.name,
          peer.public_key || null,
          peer.ip_cidr,
          peer.config_content,
          peer.qr_path || null,
          peer.conf_path || null
        ]
      );

      await db.run(
        `UPDATE devices
         SET hotspot_peer_id = ?, hotspot_peer_name = ?, wireguard_ip_cidr = ?, vpn_profile_id = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [peer.id, peer.name, peer.ip_cidr, profileId, req.auth.device.id]
      );

      profile = await db.get('SELECT * FROM vpn_profiles WHERE id = ?', [profileId]);
    }

    res.json({
      profile: {
        id: profile.id,
        hotspot_peer_id: profile.hotspot_peer_id,
        ip_cidr: profile.ip_cidr,
        config_content: profile.config_content,
        wireguard_deeplink: buildWireGuardDeepLink(profile.config_content)
      }
    });
  } catch (error) {
    console.error('Provision VPN profile error:', error);
    res.status(500).json({ error: 'Failed to provision VPN profile' });
  }
});

router.post('/:orderId/activate', async (req, res) => {
  try {
    const order = await db.get(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [req.params.orderId, req.auth.user.id]
    );

    if (!order) {
      return res.status(404).json({ error: 'Purchase not found' });
    }

    if (order.status !== 'captured' && order.status !== 'activated') {
      return res.status(409).json({ error: 'This plan cannot be activated' });
    }

    // Check voucher is not expired/disabled before calling hotspot
    const voucherCheck = await db.get('SELECT status FROM vouchers WHERE order_id = ?', [order.id]);
    if (voucherCheck && voucherCheck.status === 'disabled') {
      return res.status(410).json({ error: 'This plan has expired and can no longer be activated' });
    }

    // First-time activation: block if another plan is already active
    if (order.status === 'captured') {
      const alreadyActive = await db.get(
        'SELECT id FROM orders WHERE user_id = ? AND status = ? AND id != ?',
        [req.auth.user.id, 'activated', order.id]
      );
      if (alreadyActive) {
        return res.status(409).json({ error: 'You already have an active plan. Finish it before activating another.' });
      }
    }

    const voucher = await db.get('SELECT * FROM vouchers WHERE order_id = ?', [order.id]);
    const profile = await db.get('SELECT * FROM vpn_profiles WHERE device_id = ?', [req.auth.device.id]);

    if (!voucher) {
      return res.status(409).json({ error: 'Voucher has not been provisioned yet' });
    }

    if (!profile) {
      return res.status(409).json({ error: 'VPN profile has not been provisioned yet' });
    }

    const activation = await hotspotClient.activateSession({
      voucher_code: voucher.voucher_code,
      client_ip: profile.ip_cidr,
      display_name: req.auth.user.full_name,
      external_user_id: req.auth.user.id
    });

    await db.run(
      'UPDATE orders SET status = ?, activated_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['activated', order.id]
    );
    await db.run(
      'UPDATE vouchers SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['active', voucher.id]
    );

    res.json({
      order: await db.get('SELECT * FROM orders WHERE id = ?', [order.id]),
      voucher: await db.get('SELECT * FROM vouchers WHERE id = ?', [voucher.id]),
      session: activation.session
    });
  } catch (error) {
    console.error('Activate purchase error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to activate internet access' });
  }
});

router.get('/:orderId/usage', async (req, res) => {
  try {
    const order = await db.get(
      'SELECT * FROM orders WHERE id = ? AND user_id = ?',
      [req.params.orderId, req.auth.user.id]
    );

    if (!order) {
      return res.status(404).json({ error: 'Purchase not found' });
    }

    const voucher = await db.get('SELECT * FROM vouchers WHERE order_id = ?', [order.id]);
    const profile = await db.get('SELECT * FROM vpn_profiles WHERE device_id = ?', [req.auth.device.id]);

    if (!voucher || !profile) {
      return res.status(404).json({ error: 'Voucher or VPN profile not found for this purchase' });
    }

    const usage = await hotspotClient.getSession({
      voucherCode: voucher.voucher_code,
      clientIp: profile.ip_cidr
    });

    res.json(usage);
  } catch (error) {
    console.error('Fetch purchase usage error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to fetch current usage' });
  }
});

module.exports = router;

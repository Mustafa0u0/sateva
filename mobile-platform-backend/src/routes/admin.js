const express = require('express');
const db = require('../db');
const { requireAdminSecret } = require('../middleware/auth');

const router = express.Router();

router.use(requireAdminSecret);

router.get('/overview', async (req, res) => {
  try {
    const [users, devices, orders, capturedOrders, activeProfiles] = await Promise.all([
      db.get('SELECT COUNT(*) as total FROM users'),
      db.get('SELECT COUNT(*) as total FROM devices'),
      db.get('SELECT COUNT(*) as total FROM orders'),
      db.get('SELECT COUNT(*) as total FROM orders WHERE status IN ("captured", "activated")'),
      db.get('SELECT COUNT(*) as total FROM vpn_profiles')
    ]);

    res.json({
      total_users: users.total || 0,
      total_devices: devices.total || 0,
      total_orders: orders.total || 0,
      paid_orders: capturedOrders.total || 0,
      provisioned_vpn_profiles: activeProfiles.total || 0
    });
  } catch (error) {
    console.error('Mobile admin overview error:', error);
    res.status(500).json({ error: 'Failed to load mobile overview' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const users = await db.all(
      `SELECT u.*, COUNT(d.id) as device_count
       FROM users u
       LEFT JOIN devices d ON d.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ users });
  } catch (error) {
    console.error('Mobile admin users error:', error);
    res.status(500).json({ error: 'Failed to load mobile users' });
  }
});

router.get('/devices', async (req, res) => {
  try {
    const devices = await db.all(
      `SELECT d.*, u.full_name, u.phone
       FROM devices d
       JOIN users u ON u.id = d.user_id
       ORDER BY d.created_at DESC`
    );
    res.json({ devices });
  } catch (error) {
    console.error('Mobile admin devices error:', error);
    res.status(500).json({ error: 'Failed to load mobile devices' });
  }
});

router.get('/orders', async (req, res) => {
  try {
    const orders = await db.all(
      `SELECT o.*, u.full_name, u.phone, p.name as package_name, v.voucher_code
       FROM orders o
       JOIN users u ON u.id = o.user_id
       JOIN packages p ON p.id = o.package_id
       LEFT JOIN vouchers v ON v.order_id = o.id
       ORDER BY o.created_at DESC`
    );
    res.json({ orders });
  } catch (error) {
    console.error('Mobile admin orders error:', error);
    res.status(500).json({ error: 'Failed to load mobile orders' });
  }
});

module.exports = router;

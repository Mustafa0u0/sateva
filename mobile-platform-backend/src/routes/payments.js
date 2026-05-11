const express = require('express');
const Joi = require('joi');
const { v4: uuid } = require('uuid');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const hotspotClient = require('../services/hotspotClient');
const paypalService = require('../services/paypalService');

const router = express.Router();

const createOrderSchema = Joi.object({
  package_id: Joi.string().required(),
  return_url: Joi.string().uri().optional(),
  cancel_url: Joi.string().uri().optional()
});

const finalizeCapturedOrder = async (orderRow, capturePayload) => {
  const existingVoucher = await db.get('SELECT * FROM vouchers WHERE order_id = ?', [orderRow.id]);
  if (existingVoucher) {
    return existingVoucher;
  }

  const voucherResponse = await hotspotClient.createVoucher({
    plan_id: orderRow.hotspot_plan_id,
    count: 1
  });
  const voucher = voucherResponse.vouchers?.[0];

  if (!voucher) {
    throw new Error('Hotspot bridge did not return a voucher');
  }

  await db.run(
    `INSERT INTO vouchers
     (id, order_id, hotspot_voucher_id, hotspot_plan_id, voucher_code, status, expires_at, remaining_seconds, remaining_bytes, qr_path)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuid(),
      orderRow.id,
      voucher.id,
      orderRow.hotspot_plan_id,
      voucher.code,
      'ready',
      voucher.expires_at || null,
      null,
      null,
      voucher.qr_path || null
    ]
  );

  await db.run(
    `UPDATE orders
     SET status = ?, provider_status = ?, capture_id = ?, captured_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`,
    ['captured', capturePayload.providerStatus, capturePayload.captureId, orderRow.id]
  );

  return db.get('SELECT * FROM vouchers WHERE order_id = ?', [orderRow.id]);
};

router.post('/paypal/orders', requireAuth, async (req, res) => {
  try {
    const payload = await createOrderSchema.validateAsync(req.body, { abortEarly: false });
    const pkg = await db.get('SELECT * FROM packages WHERE id = ? AND active = 1', [payload.package_id]);

    if (!pkg) {
      return res.status(404).json({ error: 'Package not found' });
    }

    const orderId = uuid();
    const providerOrder = await paypalService.createOrder({
      orderId,
      amount: Number(pkg.price),
      currency: pkg.currency,
      packageName: pkg.name,
      returnUrl: payload.return_url,
      cancelUrl: payload.cancel_url
    });

    await db.run(
      `INSERT INTO orders
       (id, user_id, device_id, package_id, hotspot_plan_id, provider, provider_order_id, provider_status, status, amount, currency, approval_url, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderId,
        req.auth.user.id,
        req.auth.device.id,
        pkg.id,
        pkg.hotspot_plan_id,
        'paypal',
        providerOrder.providerOrderId,
        providerOrder.providerStatus,
        'pending_approval',
        pkg.price,
        pkg.currency,
        providerOrder.approvalUrl,
        JSON.stringify(providerOrder.raw)
      ]
    );

    const order = await db.get('SELECT * FROM orders WHERE id = ?', [orderId]);
    res.status(201).json({
      order: {
        id: order.id,
        provider_order_id: order.provider_order_id,
        status: order.status,
        approval_url: order.approval_url,
        amount: order.amount,
        currency: order.currency
      }
    });
  } catch (error) {
    if (error.isJoi) {
      return res.status(400).json({ error: 'Invalid payment order payload', details: error.details });
    }
    console.error('Create PayPal order error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to create PayPal order' });
  }
});

router.post('/paypal/orders/:providerOrderId/capture', requireAuth, async (req, res) => {
  try {
    const order = await db.get(
      'SELECT * FROM orders WHERE provider = ? AND provider_order_id = ? AND user_id = ? AND device_id = ?',
      ['paypal', req.params.providerOrderId, req.auth.user.id, req.auth.device.id]
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    if (order.status === 'captured' || order.status === 'activated') {
      const voucher = await db.get('SELECT * FROM vouchers WHERE order_id = ?', [order.id]);
      return res.json({ order, voucher });
    }

    const capturePayload = await paypalService.captureOrder(order.provider_order_id);
    const isCompleted =
      String(capturePayload.providerStatus || '').toUpperCase() === 'COMPLETED' ||
      String(capturePayload.captureStatus || '').toUpperCase() === 'COMPLETED';

    if (!isCompleted) {
      return res.status(409).json({ error: 'PayPal payment is not completed yet' });
    }

    const voucher = await finalizeCapturedOrder(order, capturePayload);
    const updatedOrder = await db.get('SELECT * FROM orders WHERE id = ?', [order.id]);

    res.json({
      order: updatedOrder,
      voucher
    });
  } catch (error) {
    console.error('Capture PayPal order error:', error);
    res.status(error.status || 500).json({ error: error.message || 'Failed to capture PayPal order' });
  }
});

router.post('/paypal/webhook', async (req, res) => {
  try {
    const verified = await paypalService.verifyWebhook(req.headers, req.body).catch(() => false);
    if (!verified) {
      return res.status(400).json({ error: 'Webhook verification failed' });
    }

    const eventId = req.body?.id;
    if (!eventId) {
      return res.status(400).json({ error: 'Webhook event id is required' });
    }

    const existing = await db.get('SELECT id FROM payment_events WHERE event_id = ?', [eventId]);
    if (existing) {
      return res.json({ received: true, duplicate: true });
    }

    await db.run(
      'INSERT INTO payment_events (id, provider, event_type, event_id, payload, processed_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
      [uuid(), 'paypal', req.body.event_type || 'unknown', eventId, JSON.stringify(req.body)]
    );

    res.json({ received: true });
  } catch (error) {
    console.error('PayPal webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

module.exports = router;

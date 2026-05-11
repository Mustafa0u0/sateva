const express = require('express');
const {
  listPlans,
  createVoucher,
  createWireGuardPeer,
  activateSession,
  getSessionByVoucherAndIp
} = require('../controllers/internalController');
const { requireInternalService } = require('../middleware/internalService');

const router = express.Router();

router.use(requireInternalService);

router.get('/mobile/plans', listPlans);
router.post('/mobile/vouchers', createVoucher);
router.post('/mobile/wg-peers', createWireGuardPeer);
router.post('/mobile/activate-session', activateSession);
router.get('/mobile/session', getSessionByVoucherAndIp);

module.exports = router;

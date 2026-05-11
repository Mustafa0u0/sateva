const express = require('express');
const { adminLogin, redeemVoucher, getUserSession, disconnect } = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/admin/login', adminLogin);

router.post('/redeem', redeemVoucher);

router.get('/me', authenticateToken, getUserSession);

router.post('/disconnect', authenticateToken, disconnect);

module.exports = router;
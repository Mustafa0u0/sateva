const express = require('express');
const {
  createPlan,
  getPlans,
  updatePlan,
  deletePlan,
  createWGPeer,
  getWGPeers,
  updateWGPeer,
  deleteWGPeer,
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
  generateVouchersPDF,
  generateAllVouchersPDF
} = require('../controllers/adminController');
const {
  getMobileOverview,
  getMobileUsers,
  getMobileDevices,
  getMobileOrders
} = require('../controllers/mobileAdminController');
const mdmAdmin = require('../controllers/mdmAdminController');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const database = require('../models/database');

const router = express.Router();

router.use(authenticateToken, requireAdmin);

router.get('/dashboard', getDashboardStats);

router.post('/plans', createPlan);
router.get('/plans', getPlans);
router.put('/plans/:planId', updatePlan);
router.delete('/plans/:planId', deletePlan);

// WireGuard Peers Management (replaces users)
router.post('/wg-peers', createWGPeer);
router.get('/wg-peers', getWGPeers);
router.put('/wg-peers/:peerId', updateWGPeer);
router.delete('/wg-peers/:peerId', deleteWGPeer);
// Generate config for existing peer (download existing files)
router.post('/wg-peers/:peerId/config', async (req, res) => {
  try {
    const { peerId } = req.params;
    
    const peer = await database.get('SELECT * FROM wg_peers WHERE id = ?', [peerId]);
    if (!peer) {
      return res.status(404).json({ error: 'WireGuard peer not found' });
    }

    res.json({
      peer_id: peer.id,
      qr_path: peer.qr_png_path,
      conf_path: peer.conf_path,
      ip_address: peer.ip_cidr
    });
  } catch (error) {
    console.error('Get WG config error:', error);
    res.status(500).json({ error: 'Failed to get WireGuard config' });
  }
});

// Vouchers Management (full CRUD)
router.post('/vouchers', createVouchers);
router.get('/vouchers', getVouchers);
router.put('/vouchers/:voucherId', updateVoucher);
router.delete('/vouchers/:voucherId', deleteVoucher);
router.patch('/vouchers/:voucherId/disable', disableVoucher);

// PDF Generation for vouchers
router.post('/vouchers/generate-pdf', generateVouchersPDF);
router.get('/vouchers/generate-all-pdf', generateAllVouchersPDF);

// Sessions Management (full CRUD)
router.get('/sessions', getSessions);
router.put('/sessions/:sessionId', updateSession);
router.delete('/sessions/:sessionId', deleteSession);
router.post('/sessions/:sessionId/kick', kickUser);

router.get('/audit-logs', getAuditLogs);
router.get('/mobile/overview', getMobileOverview);
router.get('/mobile/users', getMobileUsers);
router.get('/mobile/devices', getMobileDevices);
router.get('/mobile/orders', getMobileOrders);

// --- MDM bridge --------------------------------------------------------------
// Feature-flag probe (always available so the portal can hide the MDM menu) and
// a proxy to the MDM core on the mobile-platform-backend. These reuse this
// router's JWT admin auth (authenticateToken + requireAdmin above). When
// MDM_ENABLED !== 'true' the proxy handlers short-circuit to 503 and the menu
// stays hidden, so the existing portal is unchanged.
router.get('/features', mdmAdmin.getFeatures);
router.get('/mdm/status', mdmAdmin.getMdmStatus);
router.get('/mdm/devices', mdmAdmin.listDevices);
router.post('/mdm/devices', mdmAdmin.createDevice);
router.get('/mdm/devices/:id', mdmAdmin.getDevice);
router.delete('/mdm/devices/:id', mdmAdmin.retireDevice);
router.post('/mdm/devices/:id/enroll', mdmAdmin.enrollDevice);
router.get('/mdm/devices/:id/enrollment', mdmAdmin.getEnrollment);
router.get('/mdm/devices/:id/status', mdmAdmin.getStatus);
router.post('/mdm/devices/:id/command', mdmAdmin.sendDeviceCommand);
router.post('/mdm/policies/wifi', mdmAdmin.createWifiPolicy);
router.post('/mdm/policies/vpn', mdmAdmin.createVpnPolicy);
router.post('/mdm/policies/hotspot', mdmAdmin.createHotspotPolicy);
router.post('/mdm/policies/branding', mdmAdmin.createBrandingPolicy);
router.post('/mdm/policies/quota', mdmAdmin.createQuotaPolicy);
router.post('/mdm/policies/security', mdmAdmin.createSecurityPolicy);
router.post('/mdm/policies/apps', mdmAdmin.createAppsPolicy);
router.get('/mdm/policies/:deviceId', mdmAdmin.listPolicies);
router.put('/mdm/policies/:id', mdmAdmin.updatePolicy);
router.post('/mdm/policies/:id/push', mdmAdmin.pushPolicy);

module.exports = router;

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const db = require('./db');
const config = require('./config');
const { syncPackagesFromHotspot } = require('./services/packageSync');

const authRoutes = require('./routes/auth');
const catalogRoutes = require('./routes/catalog');
const deviceRoutes = require('./routes/devices');
const paymentRoutes = require('./routes/payments');
const purchaseRoutes = require('./routes/purchases');
const adminRoutes = require('./routes/admin');
const mdmRoutes = require('./routes/mdm');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(cors());
app.use(express.json({ limit: '8mb' }));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'mobile-platform',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/mobile/auth', authRoutes);
app.use('/api/mobile/catalog', catalogRoutes);
app.use('/api/mobile/devices', deviceRoutes);
app.use('/api/mobile/payments', paymentRoutes);
app.use('/api/mobile/purchases', purchaseRoutes);

// MDM routes are only mounted when the master flag is on. With MDM_ENABLED unset
// (the default) this branch is skipped entirely, so the route group does not
// exist and the existing system is byte-for-byte unchanged.
//
// This MUST be mounted BEFORE the generic '/api/mobile/admin' router below:
// app.use() is a prefix match, so '/api/mobile/admin' would otherwise swallow
// every '/api/mobile/admin/mdm/*' request (and reject the signature-authed
// webhook with the admin-secret check). Mounting the more specific path first
// lets the MDM router match and terminate its own routes.
if (config.mdm.enabled) {
  app.use('/api/mobile/admin/mdm', mdmRoutes);
  console.log('MDM layer enabled: /api/mobile/admin/mdm mounted');
}

app.use('/api/mobile/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error('Mobile platform error:', err);
  res.status(500).json({ error: 'Internal mobile platform error' });
});

const start = async () => {
  await db.init();
  try {
    await syncPackagesFromHotspot();
  } catch (error) {
    console.warn('Package sync skipped during startup:', error.message);
  }

  app.listen(config.port, () => {
    console.log(`Mobile platform backend listening on port ${config.port}`);
  });
};

start().catch((error) => {
  console.error('Failed to start mobile platform backend:', error);
  process.exit(1);
});

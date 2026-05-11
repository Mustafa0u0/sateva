const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const database = require('./models/database');
const sessionManager = require('./utils/sessionManager');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const internalRoutes = require('./routes/internal');
const { authenticateToken, requireAdmin } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3001;
const loopbackAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

const normalizeClientIp = (value = '') => {
  const candidate = String(value).split(',')[0].trim();
  if (!candidate) {
    return '';
  }
  return candidate.replace(/^\[|\]$/g, '');
};

const isPrivateNetworkIp = (ip) => {
  const normalized = normalizeClientIp(ip);
  if (!normalized) {
    return false;
  }

  if (loopbackAddresses.has(normalized)) {
    return true;
  }

  const stripped = normalized.replace(/^::ffff:/, '');
  if (/^10\./.test(stripped) || /^192\.168\./.test(stripped)) {
    return true;
  }

  const parts = stripped.split('.');
  if (parts.length === 4 && parts[0] === '172') {
    const secondOctet = Number(parts[1]);
    if (secondOctet >= 16 && secondOctet <= 31) {
      return true;
    }
  }

  return false;
};

const skipRateLimitForLocalTraffic = (req) =>
  isPrivateNetworkIp(req.ip) ||
  isPrivateNetworkIp(req.headers['x-forwarded-for']) ||
  isPrivateNetworkIp(req.socket?.remoteAddress);

// Trust proxy for accurate client IP detection (important for rate limiting)
// In development, we disable this to avoid security warnings
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1); // Trust first proxy in production
}

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : true,
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP',
  skip: skipRateLimitForLocalTraffic
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'development' ? 50 : 5,
  message: 'Too many login attempts from this IP',
  // Local admin testing should not get locked out by the shared in-memory limiter.
  skip: skipRateLimitForLocalTraffic
});
app.use('/api/auth/admin/login', authLimiter);
app.use('/api/auth/redeem', authLimiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/internal', internalRoutes);

app.get('/api/download/config/:peerId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const peer = await database.get('SELECT * FROM wg_peers WHERE id = ?', [req.params.peerId]);
    if (!peer || !peer.conf_path) {
      return res.status(404).json({ error: 'Config not found' });
    }
    
    // Check if file exists before sending
    const fs = require('fs').promises;
    try {
      await fs.access(peer.conf_path);
    } catch (error) {
      console.error('Config file not found:', peer.conf_path);
      return res.status(404).json({ error: 'Config file not found on server' });
    }
    
    res.download(peer.conf_path, `wireguard-${peer.id}.conf`);
  } catch (error) {
    console.error('Download config error:', error);
    res.status(500).json({ error: 'Failed to download config' });
  }
});

app.get('/api/download/qr/:peerId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const peer = await database.get('SELECT * FROM wg_peers WHERE id = ?', [req.params.peerId]);
    if (!peer || !peer.qr_png_path) {
      return res.status(404).json({ error: 'QR code not found' });
    }
    
    // Check if file exists before sending
    const fs = require('fs').promises;
    try {
      await fs.access(peer.qr_png_path);
    } catch (error) {
      console.error('QR file not found:', peer.qr_png_path);
      return res.status(404).json({ error: 'QR code file not found on server' });
    }
    
    res.setHeader('Content-Type', 'image/png');
    res.sendFile(path.resolve(peer.qr_png_path));
  } catch (error) {
    console.error('Download QR error:', error);
    res.status(500).json({ error: 'Failed to download QR code' });
  }
});

app.get('/api/download/voucher-qr/:voucherId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const voucher = await database.get('SELECT * FROM vouchers WHERE id = ?', [req.params.voucherId]);
    if (!voucher || !voucher.qr_path) {
      return res.status(404).json({ error: 'Voucher QR code not found' });
    }
    
    // Check if file exists before sending
    const fs = require('fs').promises;
    try {
      await fs.access(voucher.qr_path);
    } catch (error) {
      console.error('QR file not found:', voucher.qr_path);
      return res.status(404).json({ error: 'QR code file not found on server' });
    }
    
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="voucher-qr-${req.params.voucherId}.png"`);
    res.sendFile(path.resolve(voucher.qr_path));
  } catch (error) {
    console.error('Download voucher QR error:', error);
    res.status(500).json({ error: 'Failed to download voucher QR code' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build/index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

async function startServer() {
  try {
    await database.init(process.env.DB_PATH || './data/portal.db');
    
    // Start session manager
    sessionManager.start();
    
    app.listen(PORT, () => {
      console.log(`VPN Portal Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
      console.log(`Database: ${process.env.DB_PATH || './data/portal.db'}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  sessionManager.stop();
  await database.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  sessionManager.stop();
  await database.close();
  process.exit(0);
});

startServer();

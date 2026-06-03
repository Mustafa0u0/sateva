const express = require('express');
const db = require('../db');
const { syncPackagesFromHotspot } = require('../services/packageSync');

const router = express.Router();

router.get('/packages', async (req, res) => {
  try {
    const force = req.query.force === 'true';
    const staleRecord = await db.get('SELECT synced_at FROM packages ORDER BY synced_at DESC LIMIT 1');
    const shouldSync = force || !staleRecord || (Date.now() - new Date(staleRecord.synced_at).getTime()) > 5 * 60 * 1000;

    const packages = shouldSync
      ? await syncPackagesFromHotspot()
      : await db.all('SELECT * FROM packages WHERE active = 1 ORDER BY price ASC, name ASC');

    res.json({ packages });
  } catch (error) {
    console.error('Catalog packages error:', error);
    res.status(500).json({ error: 'Failed to load packages' });
  }
});

module.exports = router;

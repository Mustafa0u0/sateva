const { v4: uuid } = require('uuid');
const db = require('../db');
const hotspotClient = require('./hotspotClient');

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const syncPackagesFromHotspot = async () => {
  const { plans } = await hotspotClient.listPlans();

  for (const plan of plans) {
    const existing = await db.get('SELECT id FROM packages WHERE hotspot_plan_id = ?', [plan.id]);

    if (existing) {
      await db.run(
        `UPDATE packages
         SET code = ?, name = ?, description = ?, up_mbps = ?, down_mbps = ?, validity_seconds = ?, bytes_quota = ?,
             price = ?, active = 1, synced_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE hotspot_plan_id = ?`,
        [
          slugify(plan.name),
          plan.name,
          `${plan.up_mbps} Mbps up / ${plan.down_mbps} Mbps down`,
          plan.up_mbps,
          plan.down_mbps,
          plan.validity_seconds,
          plan.bytes_quota,
          plan.price || 0,
          plan.id
        ]
      );
      continue;
    }

    await db.run(
      `INSERT INTO packages
       (id, hotspot_plan_id, code, name, description, up_mbps, down_mbps, validity_seconds, bytes_quota, price, currency)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid(),
        plan.id,
        slugify(plan.name),
        plan.name,
        `${plan.up_mbps} Mbps up / ${plan.down_mbps} Mbps down`,
        plan.up_mbps,
        plan.down_mbps,
        plan.validity_seconds,
        plan.bytes_quota,
        plan.price || 0,
        'USD'
      ]
    );
  }

  // Deactivate packages that are no longer returned by the hotspot API (deleted/archived plans)
  const activePlanIds = plans.map((p) => p.id);
  if (activePlanIds.length > 0) {
    const placeholders = activePlanIds.map(() => '?').join(',');
    await db.run(
      `UPDATE packages SET active = 0, updated_at = CURRENT_TIMESTAMP WHERE hotspot_plan_id NOT IN (${placeholders})`,
      activePlanIds
    );
  } else {
    await db.run('UPDATE packages SET active = 0, updated_at = CURRENT_TIMESTAMP');
  }

  return db.all('SELECT * FROM packages WHERE active = 1 ORDER BY price ASC, name ASC');
};

module.exports = {
  syncPackagesFromHotspot
};

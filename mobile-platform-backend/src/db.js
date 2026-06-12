const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { dbPath } = require('./config');

class Database {
  constructor() {
    this.db = null;
  }

  init() {
    return new Promise((resolve, reject) => {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          reject(err);
          return;
        }

        this.db.run('PRAGMA foreign_keys = ON', (pragmaError) => {
          if (pragmaError) {
            reject(pragmaError);
            return;
          }

          this.createTables()
            .then(resolve)
            .catch(reject);
        });
      });
    });
  }

  createTables() {
    const statements = [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL UNIQUE,
        email TEXT,
        pin_hash TEXT,
        preferred_language TEXT DEFAULT 'en',
        profile_photo_base64 TEXT,
        profile_photo_mime_type TEXT,
        profile_photo_updated_at DATETIME,
        status TEXT NOT NULL DEFAULT 'active',
        terms_accepted_at DATETIME,
        privacy_accepted_at DATETIME,
        location_consent_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS devices (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        external_device_id TEXT NOT NULL UNIQUE,
        device_name TEXT,
        manufacturer TEXT,
        model TEXT NOT NULL,
        platform TEXT NOT NULL,
        os_version TEXT NOT NULL,
        app_version TEXT,
        push_token TEXT,
        location_lat REAL,
        location_lng REAL,
        location_accuracy REAL,
        location_city TEXT,
        location_region TEXT,
        location_country TEXT,
        location_label TEXT,
        location_recorded_at DATETIME,
        hotspot_peer_id INTEGER,
        hotspot_peer_name TEXT,
        wireguard_ip_cidr TEXT,
        vpn_profile_id TEXT,
        last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
      )`,
      `CREATE TABLE IF NOT EXISTS packages (
        id TEXT PRIMARY KEY,
        hotspot_plan_id INTEGER NOT NULL UNIQUE,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        description TEXT,
        up_mbps INTEGER NOT NULL,
        down_mbps INTEGER NOT NULL,
        validity_seconds INTEGER NOT NULL,
        bytes_quota INTEGER,
        price REAL NOT NULL DEFAULT 0,
        currency TEXT NOT NULL DEFAULT 'USD',
        active INTEGER NOT NULL DEFAULT 1,
        synced_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        device_id TEXT NOT NULL,
        package_id TEXT NOT NULL,
        hotspot_plan_id INTEGER NOT NULL,
        provider TEXT NOT NULL,
        provider_order_id TEXT UNIQUE,
        provider_status TEXT,
        status TEXT NOT NULL,
        amount REAL NOT NULL,
        currency TEXT NOT NULL,
        approval_url TEXT,
        capture_id TEXT,
        metadata TEXT,
        captured_at DATETIME,
        activated_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (device_id) REFERENCES devices (id),
        FOREIGN KEY (package_id) REFERENCES packages (id)
      )`,
      `CREATE TABLE IF NOT EXISTS vouchers (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL UNIQUE,
        hotspot_voucher_id INTEGER,
        hotspot_plan_id INTEGER NOT NULL,
        voucher_code TEXT NOT NULL UNIQUE,
        status TEXT NOT NULL,
        expires_at DATETIME,
        remaining_seconds INTEGER,
        remaining_bytes INTEGER,
        qr_path TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders (id)
      )`,
      `CREATE TABLE IF NOT EXISTS vpn_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        device_id TEXT NOT NULL UNIQUE,
        hotspot_peer_id INTEGER NOT NULL,
        hotspot_peer_name TEXT NOT NULL,
        public_key TEXT,
        ip_cidr TEXT NOT NULL,
        config_content TEXT NOT NULL,
        qr_path TEXT,
        conf_path TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (device_id) REFERENCES devices (id)
      )`,
      `CREATE TABLE IF NOT EXISTS app_sessions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        device_id TEXT NOT NULL,
        refresh_token_hash TEXT NOT NULL,
        expires_at DATETIME NOT NULL,
        revoked_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id),
        FOREIGN KEY (device_id) REFERENCES devices (id)
      )`,
      `CREATE TABLE IF NOT EXISTS payment_events (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        event_type TEXT NOT NULL,
        event_id TEXT NOT NULL UNIQUE,
        payload TEXT NOT NULL,
        processed_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        actor_type TEXT NOT NULL,
        actor_id TEXT,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT,
        details TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      // --- MDM (Mobile Device Management) tables -----------------------------
      // All namespaced with the mdm_ prefix so they can never collide with the
      // existing tables above. These are only ever read/written when MDM_ENABLED
      // is true; with the flag off they sit empty and untouched.
      `CREATE TABLE IF NOT EXISTS mdm_devices (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        serial_number TEXT,
        enrollment_status TEXT NOT NULL DEFAULT 'pending',
        google_device_id TEXT,
        last_check_in_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS mdm_enrollments (
        id TEXT PRIMARY KEY,
        device_id TEXT NOT NULL,
        enrollment_token TEXT,
        qr_code_payload TEXT,
        expires_at DATETIME,
        used_at DATETIME,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES mdm_devices (id)
      )`,
      `CREATE TABLE IF NOT EXISTS mdm_policies (
        id TEXT PRIMARY KEY,
        device_id TEXT NOT NULL,
        policy_type TEXT NOT NULL,
        config_json TEXT,
        pushed_at DATETIME,
        active INTEGER NOT NULL DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES mdm_devices (id)
      )`,
      `CREATE TABLE IF NOT EXISTS mdm_device_status (
        id TEXT PRIMARY KEY,
        device_id TEXT NOT NULL,
        wifi_connected INTEGER DEFAULT 0,
        vpn_active INTEGER DEFAULT 0,
        hotspot_broadcasting INTEGER DEFAULT 0,
        current_users INTEGER DEFAULT 0,
        data_used_today_mb INTEGER DEFAULT 0,
        revenue_today_cents INTEGER DEFAULT 0,
        reported_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (device_id) REFERENCES mdm_devices (id)
      )`
    ];

    return statements
      .reduce((promise, sql) => promise.then(() => this.run(sql)), Promise.resolve())
      .then(() => this.ensureColumns());
  }

  async ensureColumns() {
    await this.ensureColumn('users', 'pin_hash', 'TEXT');
    await this.ensureColumn('users', 'preferred_language', "TEXT DEFAULT 'en'");
    await this.ensureColumn('users', 'profile_photo_base64', 'TEXT');
    await this.ensureColumn('users', 'profile_photo_mime_type', 'TEXT');
    await this.ensureColumn('users', 'profile_photo_updated_at', 'DATETIME');
    await this.ensureColumn('devices', 'location_city', 'TEXT');
    await this.ensureColumn('devices', 'location_region', 'TEXT');
    await this.ensureColumn('devices', 'location_country', 'TEXT');
    await this.ensureColumn('devices', 'location_label', 'TEXT');
  }

  async ensureColumn(table, column, definition) {
    const columns = await this.all(`PRAGMA table_info(${table})`);
    if (columns.some((entry) => entry.name === column)) {
      return;
    }

    await this.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function onRun(error) {
        if (error) {
          reject(error);
          return;
        }

        resolve({
          id: this.lastID,
          changes: this.changes
        });
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (error, row) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(row || undefined);
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (error, rows) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(rows);
      });
    });
  }
}

module.exports = new Database();

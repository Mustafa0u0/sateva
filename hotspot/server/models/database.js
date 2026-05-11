const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class Database {
  constructor() {
    this.db = null;
  }

  init(dbPath = './data/portal.db') {
    return new Promise((resolve, reject) => {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      this.db = new sqlite3.Database(dbPath, (err) => {
        if (err) {
          reject(err);
        } else {
          console.log('Connected to SQLite database');
          this.createTables()
            .then(() => resolve())
            .catch(reject);
        }
      });
    });
  }

  createTables() {
    return new Promise((resolve, reject) => {
      const tables = [
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT,
          email TEXT UNIQUE,
          display_name TEXT,
          password_hash TEXT,
          role TEXT DEFAULT 'user' CHECK(role IN ('admin', 'user')),
          status TEXT DEFAULT 'active' CHECK(status IN ('active', 'disabled')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS plans (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          up_mbps INTEGER NOT NULL,
          down_mbps INTEGER NOT NULL,
          validity_seconds INTEGER NOT NULL,
          bytes_quota INTEGER,
          price DECIMAL(10,2) DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS wg_peers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER,
          name TEXT,
          description TEXT,
          pubkey TEXT NOT NULL UNIQUE,
          privkey_enc TEXT NOT NULL,
          ip_cidr TEXT NOT NULL UNIQUE,
          qr_png_path TEXT,
          conf_path TEXT,
          status TEXT DEFAULT 'active' CHECK(status IN ('active', 'disabled')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id) REFERENCES users (id)
        )`,
        
        `CREATE TABLE IF NOT EXISTS vouchers (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          code TEXT NOT NULL UNIQUE,
          plan_id INTEGER NOT NULL,
          status TEXT DEFAULT 'unused' CHECK(status IN ('unused', 'used', 'disabled')),
          used_by_user_id INTEGER,
          used_at DATETIME,
          expires_at DATETIME,
          qr_path TEXT,
          remaining_seconds INTEGER,
          remaining_bytes INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (plan_id) REFERENCES plans (id),
          FOREIGN KEY (used_by_user_id) REFERENCES users (id)
        )`,
        
        `CREATE TABLE IF NOT EXISTS sessions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          client_ip TEXT NOT NULL,
          plan_id INTEGER NOT NULL,
          voucher_id INTEGER,
          start_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          expires_at DATETIME NOT NULL,
          bytes_used INTEGER DEFAULT 0,
          bytes_quota INTEGER,
          wg_rx_start INTEGER,
          wg_tx_start INTEGER,
          status TEXT DEFAULT 'active' CHECK(status IN ('active', 'expired', 'closed')),
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (plan_id) REFERENCES plans (id),
          FOREIGN KEY (voucher_id) REFERENCES vouchers (id)
        )`,
        
        `CREATE TABLE IF NOT EXISTS audit_logs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          actor_id INTEGER,
          action TEXT NOT NULL,
          target TEXT,
          details TEXT,
          ip_address TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (actor_id) REFERENCES users (id)
        )`,

        `CREATE TABLE IF NOT EXISTS voucher_usage_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          voucher_id INTEGER NOT NULL,
          user_id INTEGER,
          client_ip TEXT,
          session_id INTEGER,
          used_seconds INTEGER DEFAULT 0,
          used_bytes INTEGER DEFAULT 0,
          ended_at DATETIME,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (voucher_id) REFERENCES vouchers (id),
          FOREIGN KEY (user_id) REFERENCES users (id),
          FOREIGN KEY (session_id) REFERENCES sessions (id)
        )`
      ];

      let completed = 0;
      tables.forEach((sql, index) => {
        this.db.run(sql, (err) => {
          if (err) {
            reject(err);
            return;
          }
          completed++;
          if (completed === tables.length) {
            this.ensureSchema()
              .then(() => {
                console.log('All tables created successfully');
                resolve();
              })
              .catch(reject);
          }
        });
      });
    });
  }

  async ensureSchema() {
    await this.ensureColumn('plans', 'archived_at', 'DATETIME');
  }

  async ensureColumn(tableName, columnName, columnDefinition) {
    const columns = await this.all(`PRAGMA table_info(${tableName})`);
    const exists = columns.some((column) => column.name === columnName);
    if (!exists) {
      await this.run(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`);
    }
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close(() => {
          console.log('Database connection closed');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  // WireGuard Peers functions
  async getWGPeers() {
    return this.all("SELECT * FROM wg_peers WHERE status = ? ORDER BY created_at DESC", ["active"]);
  }

  async createWGPeer(data) {
    const { name, description, pubkey, privkey, ip_cidr, conf_path, qr_path } = data;
    return this.run(
      "INSERT INTO wg_peers (name, description, pubkey, privkey_enc, ip_cidr, conf_path, qr_png_path, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [name, description, pubkey, privkey, ip_cidr, conf_path, qr_path, "active"]
    );
  }

  async updateWGPeer(id, data) {
    const { name, description, status } = data;
    return this.run(
      "UPDATE wg_peers SET name = ?, description = ?, status = ? WHERE id = ?",
      [name, description, status, id]
    );
  }

  async deleteWGPeer(id) {
    return this.run("UPDATE wg_peers SET status = ? WHERE id = ?", ["disabled", id]);
  }
}

module.exports = new Database();

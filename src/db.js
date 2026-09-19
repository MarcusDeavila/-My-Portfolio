import sqlite3 from 'sqlite3';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = `${__dirname}/../data/booking.db`;

let db;

export function initDb() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Database connection error:', err);
        reject(err);
      } else {
        console.log('✅ Database connected');
        createTables();
        resolve(db);
      }
    });
  });
}

function createTables() {
  const tables = [
    // Businesses/Users
    `CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      google_review_link TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    // Integration credentials (encrypted)
    `CREATE TABLE IF NOT EXISTS integrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      platform_user_id TEXT,
      access_token TEXT NOT NULL,
      refresh_token TEXT,
      token_expires_at DATETIME,
      settings TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(business_id) REFERENCES businesses(id),
      UNIQUE(business_id, platform)
    )`,

    // Webhooks registered
    `CREATE TABLE IF NOT EXISTS webhooks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      webhook_id TEXT,
      webhook_url TEXT NOT NULL,
      events TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(business_id) REFERENCES businesses(id)
    )`,

    // Bookings detected
    `CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      client_name TEXT,
      client_email TEXT NOT NULL,
      client_phone TEXT,
      appointment_time DATETIME NOT NULL,
      appointment_end_time DATETIME,
      service_type TEXT,
      booking_status TEXT DEFAULT 'active',
      detected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(business_id) REFERENCES businesses(id)
    )`,

    // Messages sent
    `CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_id TEXT NOT NULL,
      booking_id TEXT NOT NULL,
      platform TEXT NOT NULL,
      recipient_phone TEXT NOT NULL,
      recipient_email TEXT,
      message_type TEXT DEFAULT 'sms',
      message_content TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      sent_at DATETIME,
      failed_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(business_id) REFERENCES businesses(id),
      FOREIGN KEY(booking_id) REFERENCES bookings(id)
    )`
  ];

  tables.forEach((sql) => {
    db.run(sql, (err) => {
      if (err && !err.message.includes('already exists')) {
        console.error('Error creating table:', err);
      }
    });
  });
}

// Helper functions for secure token storage
export function encryptToken(token) {
  const algorithm = 'aes-256-cbc';
  const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-secret-key', 'salt', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(token, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

export function decryptToken(encrypted) {
  const algorithm = 'aes-256-cbc';
  const key = crypto.scryptSync(process.env.ENCRYPTION_KEY || 'default-secret-key', 'salt', 32);
  const parts = encrypted.split(':');
  const iv = Buffer.from(parts[0], 'hex');
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  let decrypted = decipher.update(parts[1], 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Database query helpers
export function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function getAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

export function allAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

export function getDb() {
  return db;
}

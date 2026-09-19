#!/usr/bin/env node

/**
 * Backend Testing Script
 *
 * This script demonstrates the complete flow:
 * 1. Connect to booking app (Calendly or Acuity)
 * 2. Receive webhook when appointment is created
 * 3. Send SMS with Google review link
 *
 * Usage:
 *   node test-flow.js [option]
 *
 * Options:
 *   calendly-oauth   - Show Calendly OAuth flow
 *   acuity-connect   - Connect to Acuity with API key
 *   test-webhook     - Simulate a booking webhook
 *   show-db          - Display database contents
 */

import axios from 'axios';
import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE_URL = 'http://localhost:3000';

const args = process.argv.slice(2);
const command = args[0] || 'help';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  red: '\x1b[31m'
};

function log(color, ...msg) {
  console.log(color + msg.join(' ') + colors.reset);
}

async function testCalendlyOAuth() {
  log(colors.blue, '📋 Calendly OAuth Flow Test\n');

  const businessId = 'test-business-' + Date.now();
  log(colors.yellow, '1️⃣  Getting OAuth URL...');

  try {
    const response = await axios.get(`${BASE_URL}/auth/calendly/start`, {
      params: { business_id: businessId }
    });

    log(colors.green, '✅ OAuth URL generated:\n');
    console.log(response.data);

    log(colors.yellow, '\n2️⃣  Next steps:');
    log(colors.yellow, '  • Click the authUrl in your browser');
    log(colors.yellow, '  • Authorize the app to access your Calendly');
    log(colors.yellow, '  • You will be redirected back with the authorization');
    log(colors.yellow, `  • Business ID: ${businessId}\n`);

  } catch (error) {
    log(colors.red, '❌ Error:', error.message);
  }
}

async function testAcuityConnect() {
  log(colors.blue, '🔐 Acuity API Connection Test\n');

  // These are placeholder credentials - replace with real ones for testing
  const credentials = {
    businessId: 'test-acuity-business',
    userId: process.env.ACUITY_USER_ID || '40274183',
    apiKey: process.env.ACUITY_API_KEY || '296381417b249c50a93dd0f861a1d2d9'
  };

  log(colors.yellow, '1️⃣  Connecting to Acuity...');
  log(colors.yellow, `   User ID: ${credentials.userId}`);
  log(colors.yellow, `   Using API Key: ${credentials.apiKey.substring(0, 8)}...`);

  try {
    const response = await axios.post(`${BASE_URL}/auth/acuity/connect`, credentials);

    log(colors.green, '\n✅ Acuity Connected!\n');
    console.log(response.data);

    log(colors.yellow, '\n2️⃣  Getting bookings...');
    const bookingsResponse = await axios.get(`${BASE_URL}/acuity/bookings/${credentials.businessId}`);

    if (bookingsResponse.data.bookings.length > 0) {
      log(colors.green, `✅ Found ${bookingsResponse.data.bookings.length} bookings\n`);
      console.log(bookingsResponse.data.bookings.slice(0, 2));
    } else {
      log(colors.yellow, '⚠️  No bookings found (this is okay for testing)\n');
    }

  } catch (error) {
    log(colors.red, '❌ Error:', error.response?.data?.error || error.message);
  }
}

async function testWebhook() {
  log(colors.blue, '🧪 Test Webhook (Simulate Booking)\n');

  const payload = {
    businessId: 'test-business-webhook',
    platform: 'test',
    clientName: 'John Doe',
    clientEmail: 'john@example.com',
    clientPhone: '+1234567890'
  };

  log(colors.yellow, '1️⃣  Sending test webhook...');
  console.log('   Payload:', payload);

  try {
    const response = await axios.post(`${BASE_URL}/webhooks/test`, payload);

    log(colors.green, '\n✅ Test webhook processed!\n');
    console.log(response.data);

    log(colors.yellow, '\n2️⃣  What happened:');
    log(colors.yellow, '   • Booking was stored in database');
    log(colors.yellow, '   • SMS was queued (mock mode)');
    log(colors.yellow, '   • Message was logged\n');

  } catch (error) {
    log(colors.red, '❌ Error:', error.message);
  }
}

function showDatabase() {
  log(colors.blue, '📊 Database Contents\n');

  const dbPath = `${__dirname}/data/booking.db`;
  const db = new sqlite3.Database(dbPath);

  const tables = ['businesses', 'integrations', 'bookings', 'messages', 'webhooks'];

  tables.forEach((table) => {
    log(colors.yellow, `\n📋 ${table.toUpperCase()}`);
    log(colors.yellow, '─'.repeat(50));

    db.all(`SELECT * FROM ${table} LIMIT 5`, (err, rows) => {
      if (err) {
        log(colors.red, 'Error:', err.message);
      } else if (rows.length === 0) {
        log(colors.yellow, '(empty)');
      } else {
        console.table(rows);
      }
    });
  });

  setTimeout(() => db.close(), 500);
}

function showHelp() {
  log(colors.blue, '🚀 Backend Testing - Booking App Integration\n');

  log(colors.yellow, 'Start the server first:');
  log(colors.yellow, '  npm install');
  log(colors.yellow, '  npm run dev\n');

  log(colors.yellow, 'Then run tests:\n');
  log(colors.green, '  node test-flow.js calendly-oauth');
  log(colors.yellow, '    → Shows Calendly OAuth setup\n');

  log(colors.green, '  node test-flow.js acuity-connect');
  log(colors.yellow, '    → Connects to Acuity with API key');
  log(colors.yellow, '    → Requires ACUITY_USER_ID and ACUITY_API_KEY\n');

  log(colors.green, '  node test-flow.js test-webhook');
  log(colors.yellow, '    → Simulates a booking event');
  log(colors.yellow, '    → Triggers SMS sending\n');

  log(colors.green, '  node test-flow.js show-db');
  log(colors.yellow, '    → Shows database contents\n');

  log(colors.blue, '📚 Complete Flow:\n');
  log(colors.yellow, '1. Business connects Calendly/Acuity via OAuth');
  log(colors.yellow, '2. Webhook registered on booking app');
  log(colors.yellow, '3. Customer books appointment');
  log(colors.yellow, '4. Booking app sends webhook to your server');
  log(colors.yellow, '5. Your server detects booking');
  log(colors.yellow, '6. SMS sent with Google review link');
  log(colors.yellow, '7. Message logged in database\n');

  log(colors.blue, '🔗 API Endpoints:\n');
  log(colors.green, '  GET  /health');
  log(colors.green, '  GET  /auth/calendly/start?business_id=123');
  log(colors.green, '  GET  /auth/calendly/callback (OAuth redirect)');
  log(colors.green, '  POST /auth/acuity/connect');
  log(colors.green, '  GET  /calendly/bookings/:businessId');
  log(colors.green, '  GET  /acuity/bookings/:businessId');
  log(colors.green, '  POST /webhooks/calendly (Calendly webhook)');
  log(colors.green, '  POST /webhooks/acuity (Acuity webhook)');
  log(colors.green, '  POST /webhooks/test (Test webhook)\n');
}

// Run command
switch (command) {
  case 'calendly-oauth':
    await testCalendlyOAuth();
    break;
  case 'acuity-connect':
    await testAcuityConnect();
    break;
  case 'test-webhook':
    await testWebhook();
    break;
  case 'show-db':
    showDatabase();
    break;
  case 'help':
  case '-h':
  case '--help':
  default:
    showHelp();
}

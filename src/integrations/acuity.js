import axios from 'axios';
import { getAsync, runAsync, encryptToken, decryptToken } from '../db.js';

const ACUITY_API_BASE = 'https://acuityscheduling.com/api/v1';

export function setupAcuityRoutes(app) {
  // Step 1: Connect with API credentials (simpler than OAuth for testing)
  app.post('/auth/acuity/connect', async (req, res) => {
    const { businessId, userId, apiKey } = req.body;

    if (!businessId || !userId || !apiKey) {
      return res.status(400).json({
        error: 'Missing required fields: businessId, userId, apiKey'
      });
    }

    try {
      // Test credentials
      const response = await axios.get(`${ACUITY_API_BASE}/me`, {
        auth: { username: userId, password: apiKey }
      });

      const userData = response.data;

      // Store integration
      const encryptedToken = encryptToken(apiKey);
      await runAsync(
        `INSERT INTO integrations
        (business_id, platform, platform_user_id, access_token)
        VALUES (?, ?, ?, ?)`,
        [businessId, 'acuity', userId, encryptedToken]
      );

      // Note: Acuity webhooks need to be created in their dashboard
      // OR via API if you have the account owner's credentials
      console.log(`✅ Acuity connected for business: ${businessId}`);

      res.json({
        success: true,
        message: 'Acuity connected!',
        businessId,
        businessName: userData.name
      });

    } catch (error) {
      console.error('Acuity connection error:', error.response?.data || error.message);
      res.status(500).json({
        error: 'Failed to connect Acuity',
        details: error.response?.data?.error || error.message
      });
    }
  });

  // Step 2: Get bookings
  app.get('/acuity/bookings/:businessId', async (req, res) => {
    try {
      const integration = await getAsync(
        'SELECT * FROM integrations WHERE business_id = ? AND platform = ?',
        [req.params.businessId, 'acuity']
      );

      if (!integration) {
        return res.status(404).json({ error: 'Acuity not connected' });
      }

      const apiKey = decryptToken(integration.access_token);
      const userId = integration.platform_user_id;

      // Get appointments
      const response = await axios.get(`${ACUITY_API_BASE}/appointments`, {
        auth: { username: userId, password: apiKey }
      });

      res.json({
        success: true,
        bookings: response.data.slice(0, 5) // Last 5
      });

    } catch (error) {
      console.error('Error fetching bookings:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Step 3: List available webhooks (Acuity allows 25 max)
  app.get('/acuity/webhooks/:businessId', async (req, res) => {
    try {
      const integration = await getAsync(
        'SELECT * FROM integrations WHERE business_id = ? AND platform = ?',
        [req.params.businessId, 'acuity']
      );

      if (!integration) {
        return res.status(404).json({ error: 'Acuity not connected' });
      }

      const apiKey = decryptToken(integration.access_token);
      const userId = integration.platform_user_id;

      const response = await axios.get(`${ACUITY_API_BASE}/webhooks`, {
        auth: { username: userId, password: apiKey }
      });

      res.json({
        success: true,
        webhooks: response.data,
        count: response.data.length,
        limit: 25
      });

    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  // Step 4: Register webhook dynamically
  app.post('/acuity/webhooks/:businessId', async (req, res) => {
    try {
      const integration = await getAsync(
        'SELECT * FROM integrations WHERE business_id = ? AND platform = ?',
        [req.params.businessId, 'acuity']
      );

      if (!integration) {
        return res.status(404).json({ error: 'Acuity not connected' });
      }

      const apiKey = decryptToken(integration.access_token);
      const userId = integration.platform_user_id;

      const webhookUrl = `${process.env.WEBHOOK_URL || 'http://localhost:3000'}/webhooks/acuity`;

      const response = await axios.post(
        `${ACUITY_API_BASE}/webhooks`,
        { target: webhookUrl, event: 'appointment.scheduled' },
        { auth: { username: userId, password: apiKey } }
      );

      await runAsync(
        `INSERT INTO webhooks
        (business_id, platform, webhook_id, webhook_url, events)
        VALUES (?, ?, ?, ?, ?)`,
        [req.params.businessId, 'acuity', response.data.id, webhookUrl, 'appointment.scheduled']
      );

      res.json({
        success: true,
        webhookId: response.data.id,
        message: 'Webhook registered'
      });

    } catch (error) {
      console.error('Webhook registration error:', error.response?.data || error.message);
      res.status(500).json({ error: error.message });
    }
  });
}

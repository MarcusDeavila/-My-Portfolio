import axios from 'axios';
import { getAsync, runAsync, allAsync, encryptToken, decryptToken } from '../db.js';

const CALENDLY_API_BASE = 'https://api.calendly.com';
const CALENDLY_OAUTH_BASE = 'https://calendly.com/oauth';

// These should be in .env
const CALENDLY_CLIENT_ID = process.env.CALENDLY_CLIENT_ID || 'test-client-id';
const CALENDLY_CLIENT_SECRET = process.env.CALENDLY_CLIENT_SECRET || 'test-client-secret';
const REDIRECT_URI = process.env.REDIRECT_URI || 'http://localhost:3000/auth/calendly/callback';

export function setupCalendlyRoutes(app) {
  // Step 1: Initiate OAuth flow
  app.get('/auth/calendly/start', (req, res) => {
    const businessId = req.query.business_id || 'test-business-' + Date.now();
    const authUrl = `${CALENDLY_OAUTH_BASE}/authorize?client_id=${CALENDLY_CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&state=${businessId}`;

    console.log(`🔐 Calendly OAuth URL generated for business: ${businessId}`);
    res.json({
      message: 'Click the link to authorize Calendly',
      authUrl,
      businessId
    });
  });

  // Step 2: Handle OAuth callback
  app.get('/auth/calendly/callback', async (req, res) => {
    const { code, state } = req.query;
    const businessId = state;

    if (!code) {
      return res.status(400).json({ error: 'No authorization code received' });
    }

    try {
      // Exchange code for access token
      const tokenResponse = await axios.post(`${CALENDLY_OAUTH_BASE}/token`, {
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
        client_id: CALENDLY_CLIENT_ID,
        client_secret: CALENDLY_CLIENT_SECRET
      });

      const { access_token, refresh_token, expires_in } = tokenResponse.data;

      // Get user info
      const userResponse = await axios.get(`${CALENDLY_API_BASE}/users/me`, {
        headers: { 'Authorization': `Bearer ${access_token}` }
      });

      const userData = userResponse.data.resource;

      // Store integration
      const encryptedToken = encryptToken(access_token);
      const expiresAt = new Date(Date.now() + expires_in * 1000);

      await runAsync(
        `INSERT INTO integrations
        (business_id, platform, platform_user_id, access_token, refresh_token, token_expires_at)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [businessId, 'calendly', userData.uri, encryptedToken, refresh_token, expiresAt]
      );

      // Register webhook
      await registerCalendlyWebhook(businessId, access_token);

      res.json({
        success: true,
        message: 'Calendly connected!',
        businessId,
        userEmail: userData.email
      });

    } catch (error) {
      console.error('OAuth error:', error.response?.data || error.message);
      res.status(500).json({ error: 'OAuth failed', details: error.message });
    }
  });

  // Step 3: Get bookings for testing
  app.get('/calendly/bookings/:businessId', async (req, res) => {
    try {
      const integration = await getAsync(
        'SELECT * FROM integrations WHERE business_id = ? AND platform = ?',
        [req.params.businessId, 'calendly']
      );

      if (!integration) {
        return res.status(404).json({ error: 'Calendly not connected for this business' });
      }

      const accessToken = decryptToken(integration.access_token);

      // Get scheduled events
      const response = await axios.get(`${CALENDLY_API_BASE}/users/me/scheduled_events`, {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });

      res.json({
        success: true,
        bookings: response.data.collection.slice(0, 5) // Last 5
      });

    } catch (error) {
      console.error('Error fetching bookings:', error.message);
      res.status(500).json({ error: error.message });
    }
  });
}

async function registerCalendlyWebhook(businessId, accessToken) {
  try {
    const webhookResponse = await axios.post(
      `${CALENDLY_API_BASE}/webhook_subscriptions`,
      {
        url: `${process.env.WEBHOOK_URL || 'http://localhost:3000'}/webhooks/calendly`,
        events: ['invitee.created', 'invitee.canceled']
      },
      {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      }
    );

    await runAsync(
      `INSERT INTO webhooks
      (business_id, platform, webhook_id, webhook_url, events)
      VALUES (?, ?, ?, ?, ?)`,
      [businessId, 'calendly', webhookResponse.data.resource.uri,
       `${process.env.WEBHOOK_URL || 'http://localhost:3000'}/webhooks/calendly`,
       'invitee.created,invitee.canceled']
    );

    console.log(`✅ Webhook registered for business ${businessId}`);
  } catch (error) {
    console.error('Webhook registration error:', error.response?.data || error.message);
  }
}

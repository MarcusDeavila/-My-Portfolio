import axios from 'axios';
import { getAsync, runAsync, encryptToken, decryptToken } from '../db.js';

const SQUARE_OAUTH_URL = 'https://connect.squareup.com/oauth2/authorize';
const SQUARE_TOKEN_URL = 'https://connect.squareup.com/v2/oauth2/token';
const SQUARE_API_URL = 'https://connect.squareup.com/v2';

export function setupSquareRoutes(app) {
  // Start OAuth flow
  app.get('/auth/square/start', async (req, res) => {
    try {
      const businessId = req.query.business_id || 'square-business-' + Date.now();

      const params = new URLSearchParams({
        client_id: process.env.SQUARE_CLIENT_ID,
        response_type: 'code',
        scope: 'APPOINTMENTS_READ APPOINTMENTS_WRITE CUSTOMERS_READ CUSTOMERS_WRITE MERCHANT_PROFILE_READ',
        redirect_uri: `${process.env.REDIRECT_URI}/auth/square/callback`,
        state: businessId
      });

      const authUrl = `${SQUARE_OAUTH_URL}?${params.toString()}`;

      res.json({
        authUrl,
        businessId,
        message: 'Redirect user to authUrl to authorize Square'
      });
    } catch (error) {
      console.error('❌ Square OAuth start error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // OAuth callback
  app.get('/auth/square/callback', async (req, res) => {
    try {
      const { code, state } = req.query;
      const businessId = state;

      if (!code) {
        return res.status(400).json({ error: 'No authorization code received' });
      }

      // Exchange code for access token
      const response = await axios.post(SQUARE_TOKEN_URL, {
        client_id: process.env.SQUARE_CLIENT_ID,
        client_secret: process.env.SQUARE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: `${process.env.REDIRECT_URI}/auth/square/callback`
      });

      const { access_token, refresh_token } = response.data;

      // Store credentials encrypted
      await runAsync(
        `INSERT OR REPLACE INTO integrations
         (business_id, platform, access_token, refresh_token)
         VALUES (?, ?, ?, ?)`,
        [businessId, 'square', encryptToken(access_token), refresh_token ? encryptToken(refresh_token) : null]
      );

      // Register webhook
      await registerSquareWebhook(businessId, access_token);

      console.log('✅ Square OAuth successful for business:', businessId);
      res.json({
        success: true,
        businessId,
        message: 'Square connected successfully. Webhooks registered.'
      });
    } catch (error) {
      console.error('❌ Square OAuth callback error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Get appointments
  app.get('/square/appointments/:businessId', async (req, res) => {
    try {
      const { businessId } = req.params;

      const integration = await getAsync(
        'SELECT access_token FROM integrations WHERE business_id = ? AND platform = ?',
        [businessId, 'square']
      );

      if (!integration) {
        return res.status(404).json({ error: 'Square not connected for this business' });
      }

      const accessToken = decryptToken(integration.access_token);

      // Get appointments from Square
      const response = await axios.get(`${SQUARE_API_URL}/appointments`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      res.json({
        businessId,
        appointments: response.data.appointments || []
      });
    } catch (error) {
      console.error('❌ Square appointments error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });
}

async function registerSquareWebhook(businessId, accessToken) {
  try {
    const webhookUrl = `${process.env.WEBHOOK_URL}/webhooks/square`;

    // Create webhook subscription
    const response = await axios.post(
      `${SQUARE_API_URL}/webhooks/subscriptions`,
      {
        subscription: {
          notification_url: webhookUrl,
          api_version: '2024-09-18'
        }
      },
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );

    const webhookId = response.data.subscription?.id;

    // Enable specific events
    if (webhookId) {
      await axios.put(
        `${SQUARE_API_URL}/webhooks/subscriptions/${webhookId}`,
        {
          subscription: {
            enabled: true,
            events: [
              'appointment.created',
              'appointment.updated'
            ]
          }
        },
        {
          headers: { Authorization: `Bearer ${accessToken}` }
        }
      );
    }

    // Store webhook info
    await runAsync(
      `INSERT OR IGNORE INTO webhooks
       (business_id, platform, webhook_id, events)
       VALUES (?, ?, ?, ?)`,
      [businessId, 'square', webhookId || 'registered', 'appointment.created,appointment.updated']
    );

    console.log('✅ Square webhook registered:', webhookId);
  } catch (error) {
    console.error('⚠️  Square webhook registration error:', error.message);
    // Don't fail OAuth if webhook registration fails - can retry later
  }
}

export async function handleSquareBooking(payload) {
  try {
    const event = payload.type;

    if (!event.includes('appointment')) {
      return { processed: false, reason: 'Not an appointment event' };
    }

    const appointmentData = payload.data?.object?.appointment;

    if (!appointmentData) {
      return { processed: false, reason: 'No appointment data in webhook' };
    }

    // Extract booking details
    const customerId = appointmentData.customer_id;
    const appointmentId = appointmentData.id;
    const startTime = appointmentData.start_at;
    const locationId = appointmentData.location_id;

    // Get business from location
    const booking = await runAsync(
      `INSERT INTO bookings
       (id, business_id, platform, client_name, client_email, client_phone, appointment_time, service_type)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        appointmentId,
        locationId || 'square-location',
        'square',
        appointmentData.customer_note || 'Square Customer',
        appointmentData.customer_email || '',
        appointmentData.customer_phone_number || '',
        startTime,
        appointmentData.service_type_id || 'Service'
      ]
    );

    console.log('✅ Square booking stored:', appointmentId);

    return {
      processed: true,
      bookingId: appointmentId,
      message: 'Square booking received and stored'
    };
  } catch (error) {
    console.error('❌ Square booking handling error:', error.message);
    throw error;
  }
}

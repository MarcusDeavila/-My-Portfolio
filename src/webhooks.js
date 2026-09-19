import crypto from 'crypto';
import { runAsync, getAsync } from './db.js';
import { sendSMS } from './sms.js';

export function setupWebhookRoutes(app) {
  // Calendly webhook
  app.post('/webhooks/calendly', async (req, res) => {
    try {
      const event = req.body;
      console.log(`📨 Calendly webhook received:`, event.event);

      // Verify signature (Calendly sends X-Calendly-Signature header)
      // For now, we'll skip verification for testing

      if (event.event === 'invitee.created') {
        await handleCalendlyBooking(event);
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Webhook error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Acuity webhook
  app.post('/webhooks/acuity', async (req, res) => {
    try {
      const event = req.body;
      console.log(`📨 Acuity webhook received:`, event.action);

      // Verify signature (Acuity sends X-Acuity-Signature)
      // For now, we'll skip verification for testing

      if (event.action === 'appointment.scheduled') {
        await handleAcuityBooking(event);
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error('Webhook error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });

  // Test webhook endpoint (for manual testing)
  app.post('/webhooks/test', async (req, res) => {
    try {
      const { businessId, platform, clientName, clientEmail, clientPhone } = req.body;

      console.log(`🧪 Test webhook received for business: ${businessId}`);

      // Simulate a booking
      const bookingId = `test-booking-${Date.now()}`;
      const googleReviewLink = 'https://maps.google.com/maps?hl=en&cid=YOUR_BUSINESS_ID';

      await runAsync(
        `INSERT INTO bookings
        (id, business_id, platform, client_name, client_email, client_phone,
         appointment_time, appointment_end_time, service_type, booking_status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bookingId,
          businessId,
          platform || 'test',
          clientName || 'Test Client',
          clientEmail || 'test@example.com',
          clientPhone || '+1234567890',
          new Date().toISOString(),
          new Date(Date.now() + 3600000).toISOString(), // 1 hour later
          'Test Service',
          'active'
        ]
      );

      // Send test SMS
      const message = `Thanks for booking! We'd love your feedback. Click here to leave a review: ${googleReviewLink}`;
      await sendSMS(businessId, bookingId, clientPhone || '+1234567890', message);

      res.json({
        success: true,
        bookingId,
        message: 'Test booking and SMS sent'
      });

    } catch (error) {
      console.error('Test webhook error:', error.message);
      res.status(500).json({ error: error.message });
    }
  });
}

async function handleCalendlyBooking(event) {
  try {
    const invitee = event.payload.invitee;
    const eventDetails = event.payload.event;

    console.log(`✅ Processing Calendly booking for ${invitee.email}`);

    // For now, we don't know which business this belongs to
    // In production, you'd look this up via the OAuth token
    const businessId = 'calendly-user-' + Date.now();

    // Store booking
    const bookingId = `calendly-${invitee.uuid}`;
    await runAsync(
      `INSERT OR IGNORE INTO bookings
      (id, business_id, platform, client_name, client_email, client_phone,
       appointment_time, service_type, booking_status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        bookingId,
        businessId,
        'calendly',
        invitee.name,
        invitee.email,
        invitee.phone_number || 'no-phone',
        eventDetails.start_time,
        eventDetails.name,
        'active'
      ]
    );

    // Get business settings (Google review link)
    const business = await getAsync(
      'SELECT google_review_link FROM businesses WHERE id = ?',
      [businessId]
    );

    const googleLink = business?.google_review_link ||
      'https://maps.google.com/maps?cid=YOUR_BUSINESS_ID';

    const message = `Thanks for booking with us! We'd love your feedback. Leave a review: ${googleLink}`;

    // Send SMS
    if (invitee.phone_number) {
      await sendSMS(businessId, bookingId, invitee.phone_number, message);
    }

  } catch (error) {
    console.error('Error processing Calendly booking:', error.message);
  }
}

async function handleAcuityBooking(event) {
  try {
    // Acuity webhook data structure
    // { action: 'appointment.scheduled', appointmentID: 123, calendarID: 456, ... }

    console.log(`✅ Processing Acuity booking - Appointment ID: ${event.appointmentID}`);

    // For now, we don't know which business this is
    // In production, you'd look this up via the calendarID or have metadata
    const businessId = 'acuity-cal-' + event.calendarID;

    const bookingId = `acuity-${event.appointmentID}`;

    // Store booking
    await runAsync(
      `INSERT OR IGNORE INTO bookings
      (id, business_id, platform, client_email, appointment_time, booking_status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        bookingId,
        businessId,
        'acuity',
        event.email || 'unknown@example.com',
        event.appointmentTime,
        'active'
      ]
    );

    // Get business settings
    const business = await getAsync(
      'SELECT google_review_link FROM businesses WHERE id = ?',
      [businessId]
    );

    const googleLink = business?.google_review_link ||
      'https://maps.google.com/maps?cid=YOUR_BUSINESS_ID';

    const message = `Thanks for booking with us! Please leave a review: ${googleLink}`;

    // Send SMS if phone available
    if (event.phone) {
      await sendSMS(businessId, bookingId, event.phone, message);
    }

  } catch (error) {
    console.error('Error processing Acuity booking:', error.message);
  }
}

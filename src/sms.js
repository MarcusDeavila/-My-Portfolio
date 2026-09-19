import { runAsync } from './db.js';

// Mock Twilio for testing (replace with real Twilio in production)
let twilioClient = null;

try {
  // In production: import twilio from 'twilio';
  // twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  console.log('⚠️  Twilio not configured (using mock mode)');
} catch (error) {
  console.log('⚠️  Twilio SDK not available (using mock mode)');
}

export async function sendSMS(businessId, bookingId, phoneNumber, message) {
  try {
    console.log(`📱 Sending SMS to ${phoneNumber}`);
    console.log(`   Message: ${message}`);

    // Store message record
    await runAsync(
      `INSERT INTO messages
      (business_id, booking_id, platform, recipient_phone, message_type,
       message_content, status, sent_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId,
        bookingId,
        'sms',
        phoneNumber,
        'sms',
        message,
        'sent', // In production, set to 'pending' until Twilio confirms
        new Date().toISOString()
      ]
    );

    // Mock SMS send (for testing without Twilio)
    if (!twilioClient) {
      console.log(`✅ [MOCK] SMS sent to ${phoneNumber}`);
      return {
        success: true,
        messageId: `mock-${Date.now()}`,
        status: 'sent',
        mock: true
      };
    }

    // Real Twilio send (requires .env configuration)
    const result = await twilioClient.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber
    });

    console.log(`✅ SMS sent successfully - SID: ${result.sid}`);

    // Update status to sent
    await runAsync(
      `UPDATE messages SET sent_at = ?, status = 'sent'
       WHERE business_id = ? AND booking_id = ? AND recipient_phone = ?`,
      [new Date().toISOString(), businessId, bookingId, phoneNumber]
    );

    return {
      success: true,
      messageId: result.sid,
      status: result.status
    };

  } catch (error) {
    console.error('❌ SMS send error:', error.message);

    // Update status to failed
    await runAsync(
      `UPDATE messages SET status = 'failed', failed_reason = ?
       WHERE business_id = ? AND booking_id = ? AND recipient_phone = ?`,
      [error.message, businessId, bookingId, phoneNumber]
    );

    throw error;
  }
}

export async function sendEmail(businessId, bookingId, email, subject, body) {
  try {
    console.log(`📧 Sending email to ${email}`);

    // Store message record
    await runAsync(
      `INSERT INTO messages
      (business_id, booking_id, platform, recipient_email, message_type,
       message_content, status, sent_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        businessId,
        bookingId,
        'email',
        email,
        'email',
        body,
        'sent',
        new Date().toISOString()
      ]
    );

    console.log(`✅ [MOCK] Email sent to ${email}`);
    return {
      success: true,
      messageId: `mock-email-${Date.now()}`,
      status: 'sent'
    };

  } catch (error) {
    console.error('❌ Email send error:', error.message);
    throw error;
  }
}

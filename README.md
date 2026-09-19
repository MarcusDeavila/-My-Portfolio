# Booking Review Automation - Backend

A backend system that connects to booking apps (Calendly, Acuity Scheduling, Square) and automatically sends SMS messages with Google review links when appointments are completed.

## 🎯 Problem Solved

**Your Challenge:**
- Business owners use different booking apps (Calendly, Acuity, Square)
- They need to send review requests to clients after appointments
- Current approach: Asking them to log into their booking app through your dashboard doesn't work

**Our Solution:**
- Business owner authenticates once via OAuth (or API key)
- Your server listens for booking events via webhooks
- SMS automatically sent when appointment completes
- No need for them to manage anything in your dashboard

## 🏗️ Architecture

```
┌─────────────────────────────────────┐
│  Business's Booking App             │
│  (Calendly, Acuity, Square)         │
└────────────────┬────────────────────┘
                 │
         Step 1: OAuth / API Key
                 │
┌────────────────▼────────────────────┐
│  Your Backend                       │
│  • Stores credentials (encrypted)   │
│  • Registers webhook               │
│  • Listens for events              │
└────────────────┬────────────────────┘
                 │
         Step 2: Webhook Event
                 │
┌────────────────▼────────────────────┐
│  Booking Detected                   │
│  • Appointment created              │
│  • Client info extracted            │
│  • SMS triggered                    │
└────────────────┬────────────────────┘
                 │
         Step 3: Send SMS
                 │
┌────────────────▼────────────────────┐
│  Client Receives SMS                │
│  "Leave a review: [Google Link]"    │
└─────────────────────────────────────┘
```

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment

```bash
cp .env.example .env
```

Edit `.env` with your credentials (see below for which ones you need).

### 3. Start Server

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

Server will start at `http://localhost:3000`

### 4. Test the Flow

```bash
# In another terminal:
node test-flow.js

# Show options:
node test-flow.js help
```

## 🔌 Integrations Supported

### Calendly (Recommended for testing)

**What You Need:**
- Calendly OAuth Client ID & Secret
- [Get them here](https://app.calendly.com/integrations/api_clients)

**How It Works:**
1. Business clicks "Connect Calendly"
2. Redirected to Calendly login
3. Authorizes your app
4. Webhooks registered automatically
5. Done - SMS sends on new bookings

**Test It:**
```bash
node test-flow.js calendly-oauth
```

### Acuity Scheduling

**What You Need:**
- Acuity User ID
- Acuity API Key
- [Get them here](https://app.acuityscheduling.com/account/settings/integrations/api)

**How It Works:**
1. Business provides User ID + API Key
2. You test the connection
3. Webhooks created via API
4. SMS sends on new appointments

**Test It:**
```bash
# Set environment variables
export ACUITY_USER_ID="40274183"
export ACUITY_API_KEY="your-api-key"

node test-flow.js acuity-connect
```

### Square (Requires Partner Setup)

**Status:** Requires Square App approval
**Alternative:** Use Webhooks if Square booking is enabled

## 📊 Database Schema

### `integrations`
Stores encrypted API credentials for each business

```sql
business_id    | platform | access_token (encrypted)
test-biz-1     | calendly | [encrypted-token]
test-biz-1     | acuity   | [encrypted-token]
```

### `bookings`
Stores detected appointments

```sql
id          | business_id | platform | client_email | appointment_time
cal-uuid-1  | test-biz-1  | calendly | john@ex.com  | 2026-09-20 14:00:00
```

### `messages`
Tracks SMS/email sending

```sql
id | business_id | booking_id | phone       | status | sent_at
1  | test-biz-1  | cal-uuid-1 | +123456789  | sent   | 2026-09-20 14:05:00
```

### `webhooks`
Tracks registered webhooks

```sql
business_id | platform | webhook_id | events
test-biz-1  | calendly | hook-123   | invitee.created,invitee.canceled
```

## 🔑 API Endpoints

### OAuth / Connection

```bash
# Calendly OAuth flow
GET /auth/calendly/start?business_id=YOUR_ID
# Returns: OAuth authorization URL

GET /auth/calendly/callback?code=XXX&state=YOUR_ID
# Called by Calendly after user authorizes

# Acuity direct connection
POST /auth/acuity/connect
{
  "businessId": "your-biz-id",
  "userId": "40274183",
  "apiKey": "your-api-key"
}
```

### Getting Bookings

```bash
# Get bookings from Calendly
GET /calendly/bookings/:businessId

# Get bookings from Acuity
GET /acuity/bookings/:businessId
```

### Webhooks

```bash
# Calendly sends here automatically
POST /webhooks/calendly
# Headers: X-Calendly-Signature

# Acuity sends here automatically
POST /webhooks/acuity
# Headers: X-Acuity-Signature

# Test webhook (simulates booking)
POST /webhooks/test
{
  "businessId": "test-biz",
  "clientName": "John Doe",
  "clientEmail": "john@example.com",
  "clientPhone": "+1234567890"
}
```

## 📱 SMS Features

### Currently Supported (Mock Mode)
- SMS sending logs to console
- No SMS provider credentials required
- Perfect for testing the flow

### Production SMS (Choose one)

**Option 1: Twilio** (Recommended)
```bash
export TWILIO_ACCOUNT_SID="your-sid"
export TWILIO_AUTH_TOKEN="your-token"
export TWILIO_PHONE_NUMBER="+1234567890"
```

**Option 2: Vonage (Nexmo)**
- Update `src/sms.js` to use Vonage SDK

**Option 3: White-Label SMS Provider**
- Update `src/sms.js` to call their API

## 🔒 Security

### Token Encryption
- All API tokens/keys encrypted in database
- Encryption key in `.env` → `ENCRYPTION_KEY`
- Uses AES-256-CBC

### Never Store:
- Business owner passwords
- Plain text API keys
- Credit card information

### Webhook Verification:
- Calendly: Verifies X-Calendly-Signature header (currently disabled in test mode)
- Acuity: Verifies X-Acuity-Signature header (currently disabled in test mode)

## 🧪 Testing Without Real Credentials

```bash
# Start server
npm run dev

# In another terminal, run test webhook
node test-flow.js test-webhook

# You should see:
# ✅ Test booking and SMS sent
# 📱 Sending SMS to +1234567890
# Message: Thanks for booking! Leave a review: [link]
```

## 📝 Workflow Example

### Step 1: Business Connects Calendly
```bash
curl http://localhost:3000/auth/calendly/start?business_id=my-biz
# Response includes: authUrl
# Business clicks → logs in to Calendly → authorizes app
```

### Step 2: Authorization Complete
- Server receives auth code
- Gets access token from Calendly
- Stores token (encrypted)
- Registers webhook
- Ready to receive bookings

### Step 3: Customer Books Appointment
- Customer opens Calendly booking link
- Selects time
- Provides email + phone
- Confirms booking

### Step 4: Webhook Received
```
POST /webhooks/calendly
{
  "event": "invitee.created",
  "payload": {
    "invitee": {
      "name": "John Doe",
      "email": "john@example.com",
      "phone_number": "+1234567890"
    },
    "event": { "name": "Service Name", "start_time": "..." }
  }
}
```

### Step 5: SMS Sent
```
TO: +1234567890
MSG: "Thanks for booking! Leave a review: https://maps.google.com/..."
```

### Step 6: Logged in Database
```sql
-- Booking stored
INSERT INTO bookings VALUES (...)

-- SMS status tracked
INSERT INTO messages VALUES (...status: 'sent'...)
```

## 🐛 Debugging

### Check if server is running
```bash
curl http://localhost:3000/health
# Response: { "status": "ok", "timestamp": "..." }
```

### View database
```bash
node test-flow.js show-db
```

### Test webhook manually
```bash
curl -X POST http://localhost:3000/webhooks/test \
  -H "Content-Type: application/json" \
  -d '{"businessId":"test","clientPhone":"+1234567890","clientEmail":"test@ex.com"}'
```

### Check logs
Look for these in console:
- ✅ Success messages
- ⚠️ Warning messages
- ❌ Error messages

## 🚨 Common Issues

### "Cannot find module 'sqlite3'"
```bash
npm install
npm rebuild sqlite3
```

### "Calendly OAuth URL not working"
- Check CALENDLY_CLIENT_ID and CALENDLY_CLIENT_SECRET in .env
- Make sure REDIRECT_URI matches what you set in Calendly

### "SMS not sending"
- Check TWILIO credentials (or mock mode logs)
- Check phone number format (+1234567890)
- Check database for message status

### "Webhook not received"
- Make sure ngrok/tunneling to make localhost public
- Check webhook URL configuration in booking app
- Verify signature validation (if enabled)

## 📈 Next Steps

1. **Add Square integration**
   - Requires Square App approval
   - Use OAuth flow similar to Calendly

2. **Add email sending**
   - Modify `src/sms.js` to add `sendEmail()`
   - Integrate with SendGrid or AWS SES

3. **Add scheduling**
   - Send SMS X hours after appointment
   - Not immediately on booking

4. **Add analytics**
   - Dashboard to show SMS stats
   - Review submission tracking

5. **Add white-label SMS**
   - Partner with SMS provider
   - Charge customers per SMS

## 📚 Resources

- [Calendly API Docs](https://developer.calendly.com)
- [Acuity API Docs](https://developers.acuityscheduling.com)
- [Twilio SMS Docs](https://www.twilio.com/docs/sms)
- [Vonage SMS API](https://developer.vonage.com/messaging/sms/overview)

## 📄 License

MIT

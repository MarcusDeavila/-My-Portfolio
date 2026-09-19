# Backend Testing Guide
## Complete Flow for Booking App Integration with SMS

This guide walks you through testing the entire system: connecting a booking app, receiving webhooks, and sending SMS messages.

---

## 🎯 What You'll Test

```
┌─────────────────────────────────────────────────────────────────┐
│ COMPLETE FLOW DEMONSTRATION                                     │
└─────────────────────────────────────────────────────────────────┘

1. SERVER SETUP
   └─ npm install
   └─ npm run dev
   └─ Server running on http://localhost:3000

2. CALENDLY OAUTH (Option A - Recommended for testing)
   └─ Business clicks "Connect Calendly"
   └─ Redirected to Calendly login
   └─ User authorizes your app
   └─ Webhook automatically registered
   └─ Server ready to receive events

3. OR ACUITY API (Option B - Faster for testing)
   └─ Business provides API credentials
   └─ Server tests connection
   └─ Webhook registered via API
   └─ Server ready to receive events

4. SIMULATE BOOKING
   └─ Test webhook sent to your server
   └─ Server processes booking
   └─ SMS message created and logged

5. VERIFY RESULTS
   └─ Check database for stored data
   └─ View SMS logs
   └─ Confirm message content
```

---

## ⚡ Quick Test (5 minutes)

### Step 1: Start the server

```bash
cd /home/user/-My-Portfolio

# Install dependencies
npm install

# Start server
npm run dev
```

You should see:
```
✅ Database connected
🚀 Server running on http://localhost:3000
```

### Step 2: Open another terminal and run test webhook

```bash
node test-flow.js test-webhook
```

### Step 3: View results

```bash
node test-flow.js show-db
```

**Done!** You've simulated the complete flow without needing real credentials.

---

## 🔐 Full Test with Calendly OAuth (20 minutes)

### Prerequisites
- Calendly account
- Calendly OAuth credentials (see setup below)

### Step 1: Get Calendly OAuth Credentials

1. Go to: https://app.calendly.com/integrations/api_clients
2. Click "Create Client"
3. Name: "Mr MVP Review Automation"
4. Website URL: `http://localhost:3000`
5. Redirect URL: `http://localhost:3000/auth/calendly/callback`
6. Note your **Client ID** and **Client Secret**

### Step 2: Configure Environment

```bash
cat > .env << EOF
PORT=3000
NODE_ENV=development
ENCRYPTION_KEY=super-secret-key-change-this-in-production
CALENDLY_CLIENT_ID=your-client-id-here
CALENDLY_CLIENT_SECRET=your-client-secret-here
REDIRECT_URI=http://localhost:3000/auth/calendly/callback
WEBHOOK_URL=http://localhost:3000
EOF
```

### Step 3: Start Server

```bash
npm run dev
```

### Step 4: Initiate OAuth Flow

```bash
node test-flow.js calendly-oauth
```

You'll see output like:
```
📋 Calendly OAuth Flow Test

1️⃣  Getting OAuth URL...
✅ OAuth URL generated:

{
  authUrl: 'https://calendly.com/oauth/authorize?client_id=...',
  businessId: 'test-business-1695141522345'
}

2️⃣  Next steps:
  • Click the authUrl in your browser
  • Authorize the app to access your Calendly
  • You will be redirected back with the authorization
  • Business ID: test-business-1695141522345
```

### Step 5: Complete Authorization

1. Copy the `authUrl`
2. Open in browser: `https://calendly.com/oauth/authorize?client_id=...`
3. Log in to your Calendly account
4. Click "Allow" to authorize
5. You'll be redirected back
6. Check server console - should show success message

### Step 6: Get Bookings (Optional)

```bash
curl http://localhost:3000/calendly/bookings/test-business-1695141522345
```

---

## 🔑 Full Test with Acuity API (10 minutes)

### Prerequisites
- Acuity Scheduling account (free tier OK)
- Acuity API credentials

### Step 1: Get Acuity Credentials

1. Go to: https://app.acuityscheduling.com/account/settings/integrations/api
2. Find your **User ID** (e.g., 40274183)
3. Copy your **API Key** (e.g., 296381417b...)

### Step 2: Configure Environment

```bash
cat > .env << EOF
PORT=3000
NODE_ENV=development
ENCRYPTION_KEY=super-secret-key
ACUITY_USER_ID=your-user-id
ACUITY_API_KEY=your-api-key
WEBHOOK_URL=http://localhost:3000
EOF
```

### Step 3: Start Server

```bash
npm run dev
```

### Step 4: Connect to Acuity

```bash
node test-flow.js acuity-connect
```

Output should show:
```
🔐 Acuity API Connection Test

1️⃣  Connecting to Acuity...
✅ Acuity Connected!
{
  success: true,
  businessId: 'test-acuity-business',
  businessName: 'Your Business Name'
}

2️⃣  Getting bookings...
✅ Found X bookings
```

### Step 5: Verify Webhooks

```bash
curl http://localhost:3000/acuity/webhooks/test-acuity-business
```

This shows existing webhooks in your Acuity account.

### Step 6: Register Webhook

```bash
curl -X POST http://localhost:3000/acuity/webhooks/test-acuity-business
```

This registers your webhook to receive booking events.

---

## 📊 Testing Different Scenarios

### Scenario 1: Test without Real Credentials

**No setup needed!**
```bash
npm run dev
node test-flow.js test-webhook
```

Perfect for verifying the architecture works.

### Scenario 2: Test Complete Flow with Mock SMS

**Steps:**
1. Start server: `npm run dev`
2. Run test: `node test-flow.js test-webhook`
3. Check database: `node test-flow.js show-db`

You'll see:
- Booking created in database
- SMS logged as "sent" (mock)
- Message content stored

### Scenario 3: Test with Real Calendly

**Steps:**
1. Get OAuth credentials
2. Update `.env`
3. Start server
4. Run: `node test-flow.js calendly-oauth`
5. Complete OAuth in browser
6. Create booking in your Calendly
7. Check server console for webhook
8. View in database

### Scenario 4: Test with Real Acuity

**Steps:**
1. Get API credentials
2. Update `.env`
3. Start server
4. Run: `node test-flow.js acuity-connect`
5. Create appointment in your Acuity
6. Check server console for webhook
7. View in database

---

## 🔍 Debugging & Verification

### Verify Server is Running

```bash
curl http://localhost:3000/health
```

Should return:
```json
{
  "status": "ok",
  "timestamp": "2026-09-19T14:30:00.000Z"
}
```

### View All Database Records

```bash
node test-flow.js show-db
```

Shows tables:
- `businesses` - Connected accounts
- `integrations` - Stored credentials (encrypted)
- `bookings` - Detected appointments
- `messages` - Sent SMS/emails
- `webhooks` - Registered webhooks

### Check SMS Sending

Look in server logs for messages like:
```
📱 Sending SMS to +1234567890
   Message: Thanks for booking! Leave a review: https://...
✅ [MOCK] SMS sent to +1234567890
```

### Test Webhook Directly

```bash
curl -X POST http://localhost:3000/webhooks/test \
  -H "Content-Type: application/json" \
  -d '{
    "businessId": "test-business",
    "clientName": "Test Client",
    "clientEmail": "test@example.com",
    "clientPhone": "+1234567890"
  }'
```

Response:
```json
{
  "success": true,
  "bookingId": "test-booking-1234567890",
  "message": "Test booking and SMS sent"
}
```

---

## 🚨 Troubleshooting

### Issue: "Cannot find module 'express'"

**Solution:**
```bash
npm install
```

### Issue: "Calendly OAuth URL not working"

**Check:**
1. `.env` has correct CLIENT_ID and CLIENT_SECRET
2. REDIRECT_URI in `.env` matches Calendly settings
3. Try: `curl http://localhost:3000/auth/calendly/start?business_id=test`

### Issue: "SMS not sending"

**Check:**
1. Phone number format: must be `+1234567890`
2. In mock mode: check console logs for `[MOCK]`
3. For Twilio: check TWILIO credentials in `.env`

### Issue: "Database error"

**Solution:**
```bash
rm data/booking.db  # Delete old database
npm run dev         # Server will recreate it
```

### Issue: "Webhook not received"

**Check:**
1. Server is running: `curl http://localhost:3000/health`
2. Webhook URL is correct in booking app settings
3. For local testing: use `ngrok` to expose localhost
4. Check server console for incoming requests

---

## 📈 What Happens at Each Step

### When You Start the Server

```
1. Express server initializes
2. Database connection established
3. Creates tables if needed
4. Routes registered:
   - Calendly OAuth
   - Acuity API
   - Webhooks
   - Test endpoints
```

### When Business Connects Calendly

```
1. User clicks OAuth URL
2. Redirected to Calendly login
3. User logs in (NOT your server)
4. User authorizes your app
5. Calendly redirects to your callback URL
6. Your server receives auth code
7. Your server exchanges code for access token
8. Token stored (encrypted) in database
9. Your server registers webhook with Calendly
10. Done - ready to receive bookings
```

### When New Booking Created

```
1. Customer books appointment in Calendly
2. Calendly webhook triggered
3. POST sent to http://localhost:3000/webhooks/calendly
4. Your server receives event
5. Booking details extracted
6. Booking stored in database
7. SMS message created
8. SMS sent to customer phone
9. Message status logged
```

### When You Check Database

```
Database shows:
- Booking: "John Doe booked with xyz@calendly.com at 2:00 PM"
- Message: "SMS sent to +1-555-123-4567 at 2:05 PM"
- Content: "Thanks for booking! Leave review: [link]"
```

---

## 🎓 Understanding the Architecture

### No Dashboard Needed

**Old (Broken) Approach:**
```
Business tries to log into their Calendly 
  through your dashboard 
  (doesn't work - Calendly blocks it)
```

**New (Working) Approach:**
```
Business authorizes your app 
  to access their Calendly 
  (via Calendly's OAuth, secure and simple)

Your server listens for events 
  from their Calendly 
  (webhooks - no polling needed)

SMS sent automatically 
  (your server sends, they don't do anything)
```

### OAuth vs API Key

| Method | Pros | Cons |
|--------|------|------|
| **OAuth** (Calendly) | Secure, no passwords shared, auto-renew | More setup |
| **API Key** (Acuity) | Simple, faster setup | Passwords stored, need renewal |

Both work! Pick what fits your business model.

---

## 🚀 Next: Going to Production

Once testing is complete:

1. **Real SMS Provider**
   - Get Twilio account
   - Add credentials to `.env`
   - Real SMS starts sending

2. **Public Webhook URL**
   - Use ngrok or AWS Lambda
   - Point booking apps to real URL
   - Not localhost anymore

3. **Secure Deployment**
   - Use production database (not SQLite)
   - Enable webhook signature verification
   - Add API authentication
   - HTTPS required

4. **Scale**
   - Multiple databases
   - Message queue (Redis)
   - Background workers

---

## 📞 Support

**Issues with testing?**

Check:
1. Server running? `curl http://localhost:3000/health`
2. Database exists? `ls data/booking.db`
3. Credentials correct? Check `.env` file
4. Port conflict? Try: `lsof -i :3000`

**Still stuck?**
- Review README.md for details
- Check server console for error messages
- Try the mock test: `node test-flow.js test-webhook`

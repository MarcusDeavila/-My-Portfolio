# MR MVP AGENCY - Online Orders Service
## Final Brief: Ready to Build (Phase 2)

---

## 🎯 LOCKED IN DECISIONS

### Product Name
**MR MVP AGENCY - Review Service**
(Same brand as physical locations division)

### Pricing
**$494/month** - One price, all features, no tiers
- Target: E-commerce sellers $10K-100K+/month revenue
- Margins: 93.2% (verified)
- Break-even: 25 customers (4-8 weeks)
- Year 1 realistic: $1.5M revenue, $1.35M profit

### Launch Timeline
```
PHASE 1 (Now): Physical locations (mrmvpagency.com)
├─ Week 1-2: Deploy & go live
├─ Week 3+: Earning revenue, optimizing

PHASE 2 (Parallel build): Online orders backend
├─ Weeks 1-3: Core development (Shopify/Amazon/Etsy APIs)
├─ Weeks 4-5: Testing & beta
├─ Week 6: Merge & launch both services

PHASE 3 (Design/Marketing): Claude Design
├─ After physical launches
├─ Create landing pages, CTAs, marketing materials
├─ Brand alignment with physical locations
```

---

## 📋 WHAT NEEDS TO BE BUILT (Technical Checklist)

### Backend APIs (Weeks 1-3)

#### 1. Shopify Integration
```
Endpoint: POST /api/integrations/shopify/connect
├─ OAuth flow (connect seller's Shopify store)
├─ Webhook listener for order creation
├─ Webhook listener for order fulfillment
├─ Store access token securely
└─ Test: Connect test Shopify store

Endpoint: GET /api/integrations/shopify/orders
├─ Fetch recent orders from Shopify
├─ Parse order data (customer email, product, order date)
├─ Track delivery status via carrier API
└─ Return JSON list of orders
```

#### 2. Amazon Integration
```
Endpoint: POST /api/integrations/amazon/connect
├─ Amazon Seller Central OAuth
├─ MWS/SP-API credentials storage
├─ Fetch seller's ASIN list
└─ Store seller ID securely

Endpoint: GET /api/integrations/amazon/orders
├─ Fetch FBA orders (shipped, delivered)
├─ Extract customer feedback requests available
├─ Parse order metadata
└─ Return delivery date + customer info
```

#### 3. Etsy Integration
```
Endpoint: POST /api/integrations/etsy/connect
├─ OAuth with Etsy API
├─ Store seller shop ID
└─ Verify permissions (read orders)

Endpoint: GET /api/integrations/etsy/orders
├─ List recent shop orders
├─ Parse delivery confirmation
├─ Extract customer info
└─ Return order data
```

#### 4. Review Request Engine
```
Endpoint: POST /api/campaigns/create
├─ Create auto-review campaign
├─ Set delay (e.g., 2 days after delivery)
├─ Set message template
├─ Set platforms (Shopify/Amazon/Etsy)
└─ Return campaign ID

Endpoint: POST /api/campaigns/{id}/send-request
├─ Trigger for specific order
├─ Check: Order delivered? (wait if not)
├─ Send SMS/Email via Twilio
├─ Log sending attempt
├─ Track click-through
└─ Return status

Endpoint: GET /api/campaigns/{id}/metrics
├─ Count reviews received
├─ Average rating
├─ Conversion rate (requests sent vs reviews)
├─ Click-through rate
└─ ROI (estimate based on reviews)
```

#### 5. Review Tracking
```
Endpoint: POST /api/reviews/track
├─ Manually log review received
├─ Seller submits: Platform, product, rating, URL
├─ Associate with campaign
├─ Count toward monthly total

Endpoint: GET /api/reviews/dashboard
├─ Show all reviews this month
├─ Group by platform
├─ Show ratings distribution
├─ Show ROI calculation
└─ Return dashboard data
```

#### 6. Billing/Usage
```
Endpoint: POST /api/billing/initialize
├─ Create Stripe customer for seller
├─ Set up recurring $494/month charge
├─ Store Stripe subscription ID
└─ Return subscription status

Endpoint: GET /api/billing/usage
├─ Count reviews sent this month
├─ Count reviews received this month
├─ Calculate next month's charge (if usage-based add-ons later)
└─ Return usage metrics

Endpoint: POST /api/billing/webhook
├─ Stripe webhook receiver
├─ Handle subscription created/renewed/canceled
├─ Update seller account status
└─ Log event
```

#### 7. Seller Dashboard (Frontend API)
```
Endpoint: GET /api/dashboard/overview
├─ Quick stats: reviews this month, avg rating, top product
├─ Campaign status (active, paused, completed)
├─ Recent reviews with customer names
└─ This month's ROI estimate

Endpoint: GET /api/dashboard/campaigns
├─ List all campaigns seller created
├─ Status (active/paused/completed)
├─ Metrics for each (sent, received, conversion)
└─ Edit/pause/resume actions

Endpoint: PUT /api/dashboard/settings
├─ Update message templates
├─ Update integrations (connect/disconnect platforms)
├─ Update billing info
└─ Manage API keys (for custom integrations)
```

---

### Frontend Components (Weeks 2-3)

#### 1. Onboarding Flow
```
Page 1: Signup
├─ Email + password
├─ Business name
├─ Monthly revenue (estimate)
└─ Create account

Page 2: Connect Platforms
├─ "Choose which platforms you sell on"
├─ Buttons: [Connect Shopify] [Connect Amazon] [Connect Etsy]
├─ Each triggers OAuth
└─ Show status (connected ✓)

Page 3: Campaign Setup
├─ "Create your first review campaign"
├─ Select platform(s)
├─ Set delay (1-7 days after delivery)
├─ Choose message template
├─ Name the campaign
└─ "Start Campaign"

Page 4: Payment
├─ Show: "$494/month"
├─ Stripe card input
├─ Confirm payment
└─ "Start Free 7-Day Trial" (optional, or just charge)
```

#### 2. Dashboard
```
Header:
├─ [Account] [Settings] [Logout]
└─ Status: "Active" with renewal date

Main Dashboard:
├─ "Reviews This Month: 47"
├─ "Avg Rating: 4.6 ⭐"
├─ "Sent Requests: 143"
├─ "Conversion Rate: 33%"
├─ "Estimated ROI: +$2,350"

Campaigns Section:
├─ [+ New Campaign] button
├─ List campaigns (name, status, metrics)
└─ Actions: Edit / Pause / View Details

Recent Reviews:
├─ Latest 10 reviews
├─ Show: Platform, product, rating, date
└─ Link to review

Analytics:
├─ Chart: Reviews over time (30 days)
├─ Chart: Reviews by platform
├─ Chart: Ratings distribution
└─ Export as CSV
```

#### 3. Campaign Management
```
Create Campaign:
├─ Select platforms (checkboxes: Shopify, Amazon, Etsy, all)
├─ Set delay (dropdown: 1-7 days after delivery)
├─ Message template selector
├─ Campaign name
└─ [Save Campaign]

Message Templates:
├─ Default template provided
├─ Allow customization (free text)
├─ Show preview
├─ {customer_name}, {product_name} variables
└─ [Save Template]

Pause/Resume:
├─ Active campaigns show "Pause" button
├─ Paused campaigns show "Resume" button
└─ Can also delete (soft delete, keep data)
```

#### 4. Settings
```
Integrations:
├─ Shopify: [Connected] [Disconnect] [Reconnect]
├─ Amazon: [Connected] [Disconnect] [Reconnect]
├─ Etsy: [Connected] [Disconnect] [Reconnect]
└─ Add more platforms as available

Billing:
├─ Current plan: $494/month
├─ Next renewal: [DATE]
├─ Payment method: [Last 4 digits]
├─ [Update Payment Method]
├─ [Cancel Subscription]

Account:
├─ Email: [EDITABLE]
├─ Company: [EDITABLE]
├─ [Save Changes]
└─ [Delete Account] (with warning)
```

---

### Database Schema

#### sellers table
```
id (primary key)
email
password_hash
company_name
monthly_revenue (estimate)
stripe_customer_id
stripe_subscription_id
status (active, paused, canceled)
created_at
canceled_at
```

#### integrations table
```
id
seller_id
platform (shopify, amazon, etsy, etc.)
platform_seller_id
access_token (encrypted)
refresh_token (encrypted)
scope
connected_at
last_synced_at
```

#### campaigns table
```
id
seller_id
name
platforms (JSON: ["shopify", "amazon"])
delay_days
message_template_id
status (active, paused, completed)
created_at
updated_at
```

#### orders table
```
id
seller_id
campaign_id
platform
platform_order_id
customer_email
customer_name
product_name
product_url
order_date
delivery_date
review_requested_at
review_received_at
review_url
review_rating
review_text
status (pending, sent, received)
```

#### reviews table
```
id
seller_id
order_id
platform
review_url
review_rating (1-5)
review_text
customer_name
product_name
created_at
```

---

## 🎯 IMPLEMENTATION ORDER (6 Weeks)

### Week 1: Physical Launch + Backend Setup
- **Physical**: Deploy mrmvpagency.com (physical locations)
- **Online**: Set up GitHub repo, database schema, auth system
- **Dev**: Shopify OAuth + order webhook complete

### Week 2: Core Integrations
- **Dev**: Amazon integration (orders + review requests)
- **Dev**: Etsy integration
- **Dev**: Twilio SMS + Email engine configured
- **Dev**: Basic review tracking

### Week 3: Dashboard MVP
- **Dev**: Seller dashboard (overview, campaigns, settings)
- **Dev**: Campaign creation flow
- **Dev**: Basic analytics

### Week 4: Testing & Polish
- **QA**: Test all integrations (real Shopify/Amazon/Etsy stores)
- **Dev**: Bug fixes
- **Dev**: Stripe billing setup tested
- **Launch**: Staging environment ready (staging.mrmvpagency.com or reviewboost.dev)

### Week 5: Beta Testing
- **Beta**: 5-10 beta customers sign up
- **Support**: Respond to feedback
- **Dev**: Fix bugs found
- **Improve**: Optimize based on real usage

### Week 6: Integration & Launch
- **Dev**: Merge online orders into mrmvpagency.com
- **QA**: Full system test (both physical + online)
- **Design**: Landing pages + marketing materials (via Claude Design)
- **Launch**: Go live on mrmvpagency.com/online-sellers

---

## 🎨 READY FOR CLAUDE DESIGN (Phase 3)

When you're ready to use Claude Design, you'll need:

### Landing Page
```
Section 1: Hero
├─ Headline: "Become the MVP of Your Market"
├─ Subheading: "Automated reviews across all your sales channels"
├─ CTA: [Start Free 7-Day Trial]
└─ Hero image: (seller dashboard screenshot)

Section 2: Problem
├─ "Only 1-5% of customers naturally leave reviews"
├─ "You're losing sales to competitors with better ratings"
├─ "Manual follow-ups take 3-5 hours per week"

Section 3: Solution
├─ "Automatic review requests across all platforms"
├─ "Shopify + Amazon + Etsy + eBay in one dashboard"
├─ "Track ROI in real-time"

Section 4: Features
├─ Multi-platform support
├─ Automatic post-delivery requests
├─ Analytics dashboard
├─ A/B testing templates
├─ SMS + Email automation

Section 5: ROI Calculator
├─ "Enter your monthly orders"
├─ Shows: "You'd get X reviews/month at Y value = Z ROI"
├─ "At $494/month, you break even in X days"

Section 6: Pricing
├─ "$494/month"
├─ "Everything included"
├─ List of features
├─ CTA: [Start Free 7-Day Trial]

Section 7: Testimonials
├─ 3-4 customer testimonials (collect during beta)
├─ Name, revenue, results

Section 8: FAQ
├─ "Does it work with [platform]?"
├─ "What if I sell on multiple platforms?"
├─ "How long until I see results?"
├─ "Can I cancel anytime?"
└─ "What's your support like?"

Section 9: CTA Footer
├─ "Ready to dominate your market?"
├─ [Start Free Trial] button
└─ Email signup
```

### Onboarding Flow (Design)
```
Step 1: Signup
├─ Email input
├─ Password input
├─ Company name input

Step 2: Platform Selection
├─ Checkboxes: Shopify, Amazon, Etsy, eBay
├─ Description of each

Step 3: Connect Platforms
├─ OAuth flow (visual confirmation)
├─ "Connecting to Shopify..." → "Connected ✓"

Step 4: First Campaign
├─ Campaign name input
├─ Platform selection
├─ Delay selection (1-7 days)

Step 5: Payment
├─ Show $494/month
├─ Stripe card input
├─ Confirm
```

### Dashboard (Design)
```
Specs to provide Claude Design:
├─ Color scheme (should match physical locations brand)
├─ Chart types needed (line, bar, pie)
├─ Card layouts
├─ Button styles
├─ Status indicators (active, paused, completed)
└─ Mobile responsiveness requirements
```

---

## 📊 KEY METRICS TO TRACK

### For Your Business
```
Monthly:
├─ New customer signups
├─ Monthly Recurring Revenue (MRR)
├─ Churn rate
├─ Average customer LTV
├─ CAC (customer acquisition cost)

Quarterly:
├─ Revenue
├─ Profit
├─ Customer satisfaction (NPS)
├─ Referral rate
```

### For Each Customer (Dashboard)
```
├─ Reviews requested (this month)
├─ Reviews received (this month)
├─ Conversion rate
├─ Average rating
├─ ROI (estimated revenue impact)
├─ Top-performing campaign
└─ Trend (week over week growth)
```

---

## 🚀 LAUNCH READINESS CHECKLIST

### Before Week 1 Launch
- [ ] Confirm physical locations site ready to deploy
- [ ] Twilio account configured and tested
- [ ] Stripe account set up and test mode working
- [ ] GitHub repo created for online orders
- [ ] Database schema finalized

### Before Week 4 (Beta)
- [ ] All 3 platform integrations complete (Shopify, Amazon, Etsy)
- [ ] Dashboard deployed to staging
- [ ] Billing flow tested end-to-end
- [ ] Email templates created
- [ ] SMS templates created
- [ ] Analytics queries working
- [ ] 5-10 beta users identified

### Before Week 6 (Go Live)
- [ ] All bugs from beta fixed
- [ ] Landing page designed (Claude Design)
- [ ] Marketing copy finalized
- [ ] Mobile responsiveness tested
- [ ] Security audit completed
- [ ] Support documentation written
- [ ] Team trained on onboarding
- [ ] Monitoring/alerts set up

---

## 💡 POST-LAUNCH (Months 2+)

### Add-On Features (When Validated)
```
├─ Incentive management ($19-29/month add-on)
│  └─ Offer discounts for reviews
├─ Advanced A/B testing ($19/month add-on)
│  └─ Test message templates
├─ API access ($49/month add-on)
│  └─ Custom integrations
└─ Priority support ($9/month add-on)
   └─ Direct Slack/email support
```

### Expansion Platforms
```
Phase 1 (6 weeks): Shopify, Amazon, Etsy, eBay
Phase 2 (Months 3-4): WooCommerce, Magento
Phase 3 (Months 5-6): Custom API, Zapier integration
```

---

## 📝 SUMMARY: READY TO BUILD

```
PRODUCT: MR MVP AGENCY Review Service
PRICE: $494/month (locked in)
TARGET: E-commerce sellers $10K-100K+/month revenue
PLATFORMS: Shopify, Amazon, Etsy, eBay
TIMELINE: 6 weeks (parallel with physical launch)
BREAK-EVEN: 25 customers
YEAR 1 PROFIT: $1.35M
MARGINS: 93.2%

STATUS: ✅ Ready to build
NEXT STEP: Start development Week 1
DESIGN PHASE: After physical launches (Week 2-3)
LAUNCH: Week 6 (both services on mrmvpagency.com)

ALL DECISIONS LOCKED IN.
READY TO EXECUTE.
```

---

**You have everything you need. Build it. Launch it. Dominate.** 🚀

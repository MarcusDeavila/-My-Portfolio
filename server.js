import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import { initDb } from './src/db.js';
import { setupCalendlyRoutes } from './src/integrations/calendly.js';
import { setupAcuityRoutes } from './src/integrations/acuity.js';
import { setupSquareRoutes } from './src/integrations/square.js';
import { setupWebhookRoutes } from './src/webhooks.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize database
initDb();

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Setup integration routes
setupCalendlyRoutes(app);
setupAcuityRoutes(app);
setupWebhookRoutes(app);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Calendly OAuth callback: http://localhost:${PORT}/auth/calendly/callback`);
  console.log(`📝 Acuity webhook endpoint: http://localhost:${PORT}/webhooks/acuity`);
  console.log(`📝 Health check: http://localhost:${PORT}/health`);
});

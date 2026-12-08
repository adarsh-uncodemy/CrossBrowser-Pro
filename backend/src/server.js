import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { connectDatabase } from './config/db.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import runRoutes from './routes/runs.js';
import analyticsRoutes from './routes/analytics.js';
import { requireAuth } from './middleware/auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT) || 5000;
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map((item) => item.trim());

app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy: false }));
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); return callback(new Error('Origin is not allowed by CORS.')); }, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use('/artifacts', express.static(path.resolve(process.cwd(), 'artifacts'), { maxAge: '1h', dotfiles: 'deny', fallthrough: false }));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, message: 'Too many authentication attempts. Try again in 15 minutes.' } });
app.get('/api/health', (_req, res) => res.json({ success: true, service: 'CrossBrowser Pro API', status: 'healthy', timestamp: new Date().toISOString() }));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/projects', requireAuth, projectRoutes);
app.use('/api/runs', requireAuth, runRoutes);
app.use('/api/analytics', requireAuth, analyticsRoutes);

app.use((req, res) => res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` }));
app.use((error, req, res, _next) => {
  console.error(`[${new Date().toISOString()}]`, error);
  if (res.headersSent) return;
  const message = process.env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : error.message || 'Internal server error.';
  const status = error.status || (error.name === 'CastError' ? 400 : error.message?.includes('CORS') ? 403 : 500);
  res.status(status).json({ success: false, message });
});

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET is missing or too short. Set a random value of at least 32 characters in backend/.env.');
  fs.mkdirSync(path.resolve(process.cwd(), 'artifacts'), { recursive: true });
  await connectDatabase();
  app.listen(port, () => console.log(`CrossBrowser Pro API listening on http://localhost:${port}`));
}

start().catch((error) => { console.error('Server startup failed:', error.message); process.exit(1); });

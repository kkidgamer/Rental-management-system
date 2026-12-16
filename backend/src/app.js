import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { db } from './database/knex.js';
import authRoutes from './modules/auth/routes.js';
import userRoutes from './modules/users/routes.js';
import propertyRoutes from './modules/properties/routes.js';
import locationRoutes from './modules/locations/routes.js';
import amenityRoutes from './modules/amenities/routes.js';
import inquiryRoutes from './modules/inquiries/routes.js';
import housingRequestRoutes from './modules/housing-requests/routes.js';
import verificationRoutes from './modules/verification/routes.js';
import adminRoutes from './modules/admin/routes.js';
import savedPropertyRoutes from './modules/saved-properties/routes.js';
import imageRoutes from './modules/images/routes.js';
import unitRoutes from './modules/units/routes.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Auth rate limiting. Generous in test/dev to avoid throttling test suites.
const authMax = process.env.NODE_ENV === 'test' ? 10000 : 20;
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: authMax });
app.use('/api/auth', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/amenities', amenityRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/housing-requests', housingRequestRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/saved-properties', savedPropertyRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/units', unitRoutes);
app.use('/uploads', express.static(process.env.UPLOAD_DIR || './uploads'));

app.get('/health', (req, res) => res.json({ status: 'healthy', version: '1.0.0' }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`Server on ${PORT}`);
  try {
    await db.raw('SELECT 1');
    console.log('Database connected');
  } catch (e) {
    console.error('Database connection failed:', e.message);
  }
});

export default app;
export { app };

import express from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as ctrl from './controller.js';

const router = express.Router();

// Advertiser-facing verification
router.post('/phone-otp', authenticate, ctrl.requestPhoneOtp);
router.post('/verify-otp', authenticate, ctrl.verifyOtp);
router.post('/identity', authenticate, ctrl.submitIdentity);
router.post('/authorization', authenticate, ctrl.submitAuthorization);
router.post('/request', authenticate, ctrl.requestPhysical);

// Verifier-facing
router.post('/inspections', authenticate, authorize('verifier', 'admin'), ctrl.submitInspectionReport);

// Admin-facing
router.get('/', authenticate, authorize('admin'), ctrl.listVerifications);
router.patch('/:id/review', authenticate, authorize('admin'), ctrl.reviewVerification);

export default router;

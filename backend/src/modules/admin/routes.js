import express from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import * as ctrl from './controller.js';

const router = express.Router();

router.get('/listings/pending', authenticate, authorize('admin'), ctrl.pendingListings);
router.patch('/listings/:id/review', authenticate, authorize('admin'), ctrl.reviewListing);
router.patch('/listings/:id/suspend', authenticate, authorize('admin'), ctrl.suspendListing);
router.get('/users', authenticate, authorize('admin'), ctrl.listUsers);
router.patch('/users/:id/suspend', authenticate, authorize('admin'), ctrl.suspendUser);
router.get('/reports', authenticate, authorize('admin'), ctrl.listReports);
router.patch('/reports/:id/review', authenticate, authorize('admin'), ctrl.reviewReport);
router.get('/audit-logs', authenticate, authorize('admin'), ctrl.auditLogs);

export default router;

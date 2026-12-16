import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from '../properties/controller.js';

const router = express.Router();

// Canonical unit availability endpoint: PATCH /api/units/:id/availability
router.patch('/:id/availability', authenticate, ctrl.updateAvailability);

export default router;
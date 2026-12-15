import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './controller.js';

const router = express.Router();

router.get('/', ctrl.searchProperties);
router.get('/:id', ctrl.getProperty);
router.post('/', authenticate, ctrl.createProperty);
router.patch('/:id', authenticate, ctrl.updateProperty);
router.delete('/:id', authenticate, ctrl.archiveProperty);
router.post('/:id/units', authenticate, ctrl.createUnit);
router.patch('/units/:id/availability', authenticate, ctrl.updateAvailability);

export default router;

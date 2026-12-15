import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './controller.js';

const router = express.Router();

router.get('/', authenticate, ctrl.listSaved);
router.post('/:propertyId', authenticate, ctrl.addSaved);
router.delete('/:propertyId', authenticate, ctrl.removeSaved);

export default router;
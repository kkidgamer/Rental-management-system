import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './controller.js';

const router = express.Router();

router.post('/', authenticate, ctrl.createHousingRequest);
router.get('/', authenticate, ctrl.housingRequests);

export default router;

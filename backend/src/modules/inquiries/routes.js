import express from 'express';
import { authenticate } from '../../middleware/auth.js';
import * as ctrl from './controller.js';

const router = express.Router();

router.post('/', authenticate, ctrl.createInquiry);
router.get('/mine', authenticate, ctrl.myInquiries);

export default router;

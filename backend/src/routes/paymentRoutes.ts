import { Router } from 'express';
import {
  createPaymentOrder,
  getUpiConfig,
  verifyPayment,
} from '../controllers/paymentController.js';
import { optionalAuth } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/upi-config', getUpiConfig);
router.post('/create-order', optionalAuth, createPaymentOrder);
router.post('/verify', optionalAuth, verifyPayment);

export default router;

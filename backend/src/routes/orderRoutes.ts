import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  getOrders,
  updateOrderStatus,
  verifyOrderPayment,
} from '../controllers/orderController.js';
import {
  authorizeRoles,
  optionalAuth,
  verifyToken,
} from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/', optionalAuth, createOrder);
router.get('/my', verifyToken, getMyOrders);
router.get('/', verifyToken, authorizeRoles('ADMIN', 'MANAGER'), getOrders);
router.patch(
  '/:id/verify-payment',
  verifyToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  verifyOrderPayment
);
router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  updateOrderStatus
);

export default router;

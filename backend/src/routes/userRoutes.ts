import { Router } from 'express';
import {
  changeUserRole,
  getAllUsersList,
  getManagerDashboard,
  getUserDashboard,
} from '../controllers/userController.js';
import {
  authorizeRoles,
  verifyToken,
} from '../middlewares/authMiddleware.js';

const router = Router();

router.get(
  '/dashboard',
  verifyToken,
  authorizeRoles('USER', 'MANAGER', 'ADMIN'),
  getUserDashboard
);
router.get(
  '/manager',
  verifyToken,
  authorizeRoles('MANAGER', 'ADMIN'),
  getManagerDashboard
);
router.get('/', verifyToken, authorizeRoles('ADMIN'), getAllUsersList);
router.patch('/:id/role', verifyToken, authorizeRoles('ADMIN'), changeUserRole);

export default router;

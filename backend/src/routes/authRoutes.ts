import { Router } from 'express';
import {
  forgotPassword,
  getProfile,
  login,
  logout,
  register,
  resetPassword,
} from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', verifyToken, getProfile);
router.post('/logout', verifyToken, logout);

export default router;

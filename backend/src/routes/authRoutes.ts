import { Router } from 'express';
import {
  getProfile,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', verifyToken, getProfile);
router.post('/logout', verifyToken, logout);

export default router;

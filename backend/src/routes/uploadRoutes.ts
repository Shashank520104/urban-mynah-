import { Router } from 'express';
import {
  handleProductImageUpload,
  uploadMiddleware,
} from '../controllers/uploadController.js';
import {
  authorizeRoles,
  verifyToken,
} from '../middlewares/authMiddleware.js';

const router = Router();

router.post(
  '/product-image',
  verifyToken,
  authorizeRoles('ADMIN'),
  uploadMiddleware.single('image'),
  handleProductImageUpload
);

export default router;

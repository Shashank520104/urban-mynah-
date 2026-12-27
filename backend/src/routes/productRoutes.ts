import { Router } from 'express';
import {
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  updateProduct,
} from '../controllers/productController.js';
import {
  authorizeRoles,
  verifyToken,
} from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.post('/', verifyToken, authorizeRoles('ADMIN'), createProduct);
router.patch('/:id', verifyToken, authorizeRoles('ADMIN'), updateProduct);
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), deleteProduct);

export default router;

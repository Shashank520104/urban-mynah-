import { Router } from 'express';
import {
  addProductReview,
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  getProductReviews,
  updateProduct,
} from '../controllers/productController.js';
import {
  authorizeRoles,
  verifyToken,
} from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);
router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', verifyToken, addProductReview);
router.post('/', verifyToken, authorizeRoles('ADMIN'), createProduct);
router.patch('/:id', verifyToken, authorizeRoles('ADMIN'), updateProduct);
router.delete('/:id', verifyToken, authorizeRoles('ADMIN'), deleteProduct);

export default router;

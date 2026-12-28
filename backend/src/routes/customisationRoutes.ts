import { Router } from 'express';
import {
  createCustomisation,
  getCustomisations,
  updateCustomisationStatus,
} from '../controllers/customisationController.js';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', verifyToken, authorizeRoles('ADMIN', 'MANAGER'), getCustomisations);
router.post('/', createCustomisation);
router.patch(
  '/:id/status',
  verifyToken,
  authorizeRoles('ADMIN', 'MANAGER'),
  updateCustomisationStatus
);

export default router;

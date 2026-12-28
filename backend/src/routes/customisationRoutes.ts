import { Router } from 'express';
import { createCustomisation, getCustomisations } from '../controllers/customisationController.js';
import { authorizeRoles, verifyToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/', verifyToken, authorizeRoles('ADMIN', 'MANAGER'), getCustomisations);
router.post('/', createCustomisation);

export default router;

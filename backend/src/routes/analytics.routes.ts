import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { getDashboardStats, getSystemLogs } from '../controllers/misc.controller';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

router.get('/dashboard', getDashboardStats);
router.get('/logs', getSystemLogs);

export default router;

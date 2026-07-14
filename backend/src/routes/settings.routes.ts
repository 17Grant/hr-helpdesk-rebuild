import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { getSettings, updateSettings, testEmail } from '../controllers/misc.controller';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

router.get('/', getSettings);
router.put('/', updateSettings);
router.post('/test-email', testEmail);

export default router;

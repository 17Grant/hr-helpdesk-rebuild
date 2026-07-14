import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { triggerRetrain, getMLStatus } from '../controllers/misc.controller';

const router = Router();
router.use(authenticate, authorize('ADMIN'));

router.get('/status', getMLStatus);
router.post('/retrain', triggerRetrain);

export default router;

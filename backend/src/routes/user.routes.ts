import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { getUsers, createUser, updateUser, deleteUser, getAgents } from '../controllers/user.controller';

const router = Router();
router.use(authenticate);

router.get('/agents', getAgents);
router.get('/', authorize('ADMIN'), getUsers);
router.post('/', authorize('ADMIN'), createUser);
router.patch('/:id', authorize('ADMIN'), updateUser);
router.delete('/:id', authorize('ADMIN'), deleteUser);

export default router;

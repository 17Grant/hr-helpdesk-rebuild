import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../controllers/misc.controller';

const router = Router();
router.get('/', authenticate, getCategories);
router.post('/', authenticate, authorize('ADMIN'), createCategory);
router.patch('/:id', authenticate, authorize('ADMIN'), updateCategory);
router.delete('/:id', authenticate, authorize('ADMIN'), deleteCategory);

export default router;

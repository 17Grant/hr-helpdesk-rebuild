import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';
import {
  getArticles,
  searchArticles,
  getArticle,
  createArticle,
  updateArticle,
  deleteArticle,
  addAttachments,
  deleteAttachment,
} from '../controllers/kb.controller';

const router = Router();

router.use(authenticate);

// Reads — all authenticated roles (Employee gets published-only, enforced in controller)
router.get('/', getArticles);
router.get('/search', searchArticles);
router.get('/:id', getArticle);

// Writes — HR Agent + Admin only
router.post('/', authorize('HR_AGENT', 'ADMIN'), upload.array('attachments', 5), createArticle);
router.patch('/:id', authorize('HR_AGENT', 'ADMIN'), updateArticle);
router.delete('/:id', authorize('HR_AGENT', 'ADMIN'), deleteArticle);

router.post('/:id/attachments', authorize('HR_AGENT', 'ADMIN'), upload.array('attachments', 5), addAttachments);
router.delete('/:id/attachments/:attachmentId', authorize('HR_AGENT', 'ADMIN'), deleteAttachment);

export default router;
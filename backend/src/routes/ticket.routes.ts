import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { upload } from '../middleware/upload.middleware';
import {
  createTicket, getTickets, getTicket, updateTicket,
  addComment, bulkAssign, getUncategorizedTickets,
  suggestCategory, applySuggestion,
} from '../controllers/ticket.controller';

const router = Router();

router.use(authenticate);

router.get('/', getTickets);
router.post('/', upload.array('attachments', 5), createTicket);
router.get('/uncategorized', authorize('HR_AGENT', 'ADMIN'), getUncategorizedTickets);
router.get('/:id', getTicket);
router.patch('/:id', authorize('HR_AGENT', 'ADMIN'), updateTicket);
router.post('/:id/comments', addComment);
router.post('/:id/suggest', authorize('HR_AGENT', 'ADMIN'), suggestCategory);
router.post('/:id/apply-suggestion', authorize('HR_AGENT', 'ADMIN'), applySuggestion);
router.post('/bulk-assign', authorize('ADMIN'), bulkAssign);

export default router;

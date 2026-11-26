import { Router } from 'express';
import {
  getDiscussions,
  createDiscussion,
  getDiscussionById,
  addReply,
  acceptReply,
} from '../controllers/discussionController.js';
import { authenticateUser } from '../middlewares/auth.js';

const router = Router();

router.use(authenticateUser);

router.get('/groups/:id/discussions', getDiscussions);
router.post('/groups/:id/discussions', createDiscussion);
router.get('/discussions/:id', getDiscussionById);
router.post('/discussions/:id/replies', addReply);
router.patch('/discussions/:id/accept-reply/:replyId', acceptReply);

export default router;

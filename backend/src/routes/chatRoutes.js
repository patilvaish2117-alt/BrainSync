import { Router } from 'express';
import { getMessages, sendMessage, deleteMessage } from '../controllers/chatController.js';
import { authenticateUser } from '../middlewares/auth.js';

const router = Router();

router.use(authenticateUser);

router.get('/groups/:id/messages', getMessages);
router.post('/groups/:id/messages', sendMessage);
router.delete('/groups/:id/messages/:messageId', deleteMessage);

export default router;

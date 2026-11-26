import { Router } from 'express';
import { explain, summarize, generateQuiz } from '../controllers/aiController.js';
import { authenticateUser } from '../middlewares/auth.js';

const router = Router();

// Student AI Assistant endpoints (Requires user auth)
router.use(authenticateUser);

router.post('/explain', explain);
router.post('/summarize', summarize);
router.post('/quiz', generateQuiz);

export default router;

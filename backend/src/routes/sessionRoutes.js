import { Router } from 'express';
import { getSessions, createSession, rsvpSession, getMyUpcomingSessions } from '../controllers/sessionController.js';
import { authenticateUser } from '../middlewares/auth.js';

const router = Router();

router.use(authenticateUser);

router.get('/sessions/my-upcoming', getMyUpcomingSessions);
router.get('/groups/:id/sessions', getSessions);
router.post('/groups/:id/sessions', createSession);
router.post('/sessions/:id/rsvp', rsvpSession);

export default router;

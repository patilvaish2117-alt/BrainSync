import { Router } from 'express';
import { register, login, getMe, updateProfile, getUserById } from '../controllers/authController.js';
import { authenticateUser } from '../middlewares/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticateUser, getMe);
router.put('/profile', authenticateUser, updateProfile);
router.get('/users/:id', authenticateUser, getUserById);

export default router;

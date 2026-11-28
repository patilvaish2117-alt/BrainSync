import express from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';
import * as authController from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';

const router = express.Router();
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: config.nodeEnv === 'production' ? 10 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts. Please try again in 15 minutes.' },
});
const registrationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: config.nodeEnv === 'production' ? 5 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many registration attempts. Please try again later.' },
});

router.post('/register', registrationRateLimit, authController.register);
router.post('/login', authRateLimit, authController.login);
router.get('/me', requireAuth, authController.getMe);
router.put('/profile', requireAuth, authController.updateProfile);

export default router;

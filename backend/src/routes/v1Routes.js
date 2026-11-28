import express from 'express';
import * as v1Controller from '../controllers/v1Controller.js';
import { requireAuth } from '../middlewares/auth.js';
import { requireApiKey } from '../middlewares/apiKeyAuth.js';

const router = express.Router();

router.get('/', v1Controller.getV1Root);

// AI Assistant
router.post('/ai/tutor', requireAuth, v1Controller.handleAiTutor);

// Data Export (Accessible via Bearer JWT or API Key)
router.get('/export/groups', requireApiKey('read'), v1Controller.exportGroups);
router.get('/export/resources', requireApiKey('read'), v1Controller.exportResources);

// Student API Keys Management
router.get('/keys', requireAuth, v1Controller.listKeys);
router.post('/keys', requireAuth, v1Controller.createKey);
router.delete('/keys/:id', requireAuth, v1Controller.revokeKey);

// Student Webhooks Management
router.get('/webhooks', requireAuth, v1Controller.listWebhooks);
router.post('/webhooks', requireAuth, v1Controller.createWebhook);
router.delete('/webhooks/:id', requireAuth, v1Controller.deleteWebhook);

export default router;

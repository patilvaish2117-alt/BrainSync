import { Router } from 'express';
import {
  getResources,
  uploadResource,
  getResourceById,
  deleteResource,
  voteResource,
  recordDownload,
} from '../controllers/resourceController.js';
import { authenticateUser } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';

const router = Router();

router.use(authenticateUser);

router.get('/', getResources);
router.post('/', upload.single('file'), uploadResource);
router.get('/:id', getResourceById);
router.delete('/:id', deleteResource);
router.post('/:id/vote', voteResource);
router.post('/:id/download', recordDownload);

export default router;

import { Router } from 'express';
import {
  getGroups,
  createGroup,
  getGroupById,
  updateGroup,
  joinGroupByCode,
  joinPublicGroup,
  leaveGroup,
  getMembers,
  removeMember,
  sendInvitation,
  getMyInvitations,
  respondToInvitation,
  requestToJoin,
  getJoinRequests,
  respondToJoinRequest,
} from '../controllers/groupController.js';
import { authenticateUser } from '../middlewares/auth.js';

const router = Router();

router.use(authenticateUser);

router.get('/', getGroups);
router.post('/', createGroup);
router.post('/join-code', joinGroupByCode);
router.get('/invitations/my', getMyInvitations);
router.post('/invitations/:id/respond', respondToInvitation);

router.get('/:id', getGroupById);
router.put('/:id', updateGroup);
router.post('/:id/join', joinPublicGroup);
router.post('/:id/leave', leaveGroup);

router.get('/:id/members', getMembers);
router.delete('/:id/members/:userId', removeMember);

router.post('/:id/invitations', sendInvitation);
router.post('/:id/requests', requestToJoin);
router.get('/:id/requests', getJoinRequests);
router.post('/:id/requests/:requestId/respond', respondToJoinRequest);

export default router;

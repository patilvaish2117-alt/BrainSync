import { db } from '../config/db.js';
import { generateInviteCode } from '../utils/helpers.js';
import { createNotification } from '../utils/notificationHelper.js';
import { dispatchWebhookEvent } from '../services/webhookService.js';

export const getGroups = (req, res) => {
  const { search, subject, joined } = req.query;
  const userId = req.user.id;

  let groups = db.table('groups').find();

  if (joined === 'true') {
    const memberGroupIds = db.table('group_members').find((m) => m.user_id === userId).map((m) => m.group_id);
    groups = groups.filter((g) => memberGroupIds.includes(g.id));
  } else if (joined === 'false') {
    const memberGroupIds = db.table('group_members').find((m) => m.user_id === userId).map((m) => m.group_id);
    groups = groups.filter((g) => !memberGroupIds.includes(g.id) && !g.is_private);
  }

  if (subject && subject !== 'All') {
    groups = groups.filter((g) => g.subject.toLowerCase() === subject.toLowerCase());
  }

  if (search) {
    const query = search.toLowerCase();
    groups = groups.filter((g) => g.name.toLowerCase().includes(query) || g.description.toLowerCase().includes(query) || g.subject.toLowerCase().includes(query));
  }

  const enrichedGroups = groups.map((g) => {
    const memberCount = db.table('group_members').count((m) => m.group_id === g.id);
    const membership = db.table('group_members').findOne((m) => m.group_id === g.id && m.user_id === userId);
    const resourceCount = db.table('resources').count((r) => r.group_id === g.id);

    return {
      ...g,
      memberCount,
      resourceCount,
      isMember: !!membership,
      userRole: membership?.role || null,
    };
  });

  res.status(200).json({ success: true, groups: enrichedGroups });
};

export const createGroup = (req, res) => {
  const { name, description, subject, is_private, avatar_url } = req.body;

  if (!name || !subject) {
    return res.status(400).json({ success: false, error: 'Group name and subject are required.' });
  }

  const inviteCode = generateInviteCode();

  const newGroup = db.table('groups').insert({
    name,
    description: description || '',
    subject,
    is_private: Boolean(is_private),
    invite_code: inviteCode,
    creator_id: req.user.id,
    avatar_url: avatar_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(name)}`,
  });

  // Automatically add creator as admin
  db.table('group_members').insert({
    group_id: newGroup.id,
    user_id: req.user.id,
    role: 'admin',
  });

  // Create initial Pomodoro state
  db.table('group_pomodoro_state').insert({
    group_id: newGroup.id,
    host_id: req.user.id,
    mode: 'study',
    duration_seconds: 1500,
    started_at: new Date().toISOString(),
    is_running: false,
    cycle_count: 1,
  });

  res.status(201).json({
    success: true,
    message: 'Study group created successfully!',
    group: {
      ...newGroup,
      memberCount: 1,
      isMember: true,
      userRole: 'admin',
    },
  });
};

export const getGroupById = (req, res) => {
  const group = db.table('groups').findById(req.params.id);
  if (!group) {
    return res.status(404).json({ success: false, error: 'Study group not found.' });
  }

  const membership = db.table('group_members').findOne((m) => m.group_id === group.id && m.user_id === req.user.id);
  const memberCount = db.table('group_members').count((m) => m.group_id === group.id);
  const resourceCount = db.table('resources').count((r) => r.group_id === group.id);
  const discussionCount = db.table('discussions').count((d) => d.group_id === group.id);

  if (group.is_private && !membership && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      error: 'This is a private study group. You must join via invite code or request access.',
      group: {
        id: group.id,
        name: group.name,
        subject: group.subject,
        description: group.description,
        is_private: true,
        memberCount,
        isMember: false,
      },
    });
  }

  res.status(200).json({
    success: true,
    group: {
      ...group,
      memberCount,
      resourceCount,
      discussionCount,
      isMember: !!membership,
      userRole: membership?.role || null,
    },
  });
};

export const updateGroup = (req, res) => {
  const { id } = req.params;
  const membership = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === req.user.id);

  if ((!membership || membership.role !== 'admin') && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only group administrators can modify settings.' });
  }

  const { name, description, subject, is_private, avatar_url } = req.body;
  const updated = db.table('groups').update(id, {
    ...(name && { name }),
    ...(description !== undefined && { description }),
    ...(subject && { subject }),
    ...(is_private !== undefined && { is_private: Boolean(is_private) }),
    ...(avatar_url && { avatar_url }),
  });

  res.status(200).json({ success: true, message: 'Group updated successfully!', group: updated });
};

export const joinGroupByCode = (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) {
    return res.status(400).json({ success: false, error: 'Invite code is required.' });
  }

  const group = db.table('groups').findOne((g) => g.invite_code.toUpperCase() === inviteCode.trim().toUpperCase());
  if (!group) {
    return res.status(404).json({ success: false, error: 'Invalid invite code. No group matches this code.' });
  }

  const existingMember = db.table('group_members').findOne((m) => m.group_id === group.id && m.user_id === req.user.id);
  if (existingMember) {
    return res.status(400).json({ success: false, error: 'You are already a member of this study group.', groupId: group.id });
  }

  db.table('group_members').insert({
    group_id: group.id,
    user_id: req.user.id,
    role: 'member',
  });

  createNotification({
    userId: group.creator_id,
    actorId: req.user.id,
    type: 'member_joined',
    title: 'New Member Joined!',
    message: `${req.user.full_name} joined "${group.name}" using invite code.`,
    link: `/groups/${group.id}?tab=members`,
  });

  dispatchWebhookEvent('member.joined', {
    groupId: group.id,
    groupName: group.name,
    userId: req.user.id,
    userName: req.user.full_name,
    method: 'invite_code',
  });

  res.status(200).json({
    success: true,
    message: `Successfully joined ${group.name}!`,
    groupId: group.id,
  });
};

export const joinPublicGroup = (req, res) => {
  const group = db.table('groups').findById(req.params.id);
  if (!group) {
    return res.status(404).json({ success: false, error: 'Group not found.' });
  }

  if (group.is_private) {
    return res.status(403).json({ success: false, error: 'This group is private. You must request access or use an invite code.' });
  }

  const existing = db.table('group_members').findOne((m) => m.group_id === group.id && m.user_id === req.user.id);
  if (existing) {
    return res.status(400).json({ success: false, error: 'Already a member.' });
  }

  db.table('group_members').insert({
    group_id: group.id,
    user_id: req.user.id,
    role: 'member',
  });

  dispatchWebhookEvent('member.joined', {
    groupId: group.id,
    groupName: group.name,
    userId: req.user.id,
    userName: req.user.full_name,
    method: 'public_join',
  });

  res.status(200).json({ success: true, message: `Joined ${group.name} successfully!` });
};

export const leaveGroup = (req, res) => {
  const group = db.table('groups').findById(req.params.id);
  if (!group) {
    return res.status(404).json({ success: false, error: 'Group not found.' });
  }

  db.table('group_members').deleteWhere((m) => m.group_id === group.id && m.user_id === req.user.id);
  res.status(200).json({ success: true, message: `Left ${group.name}.` });
};

export const getMembers = (req, res) => {
  const { id } = req.params;
  const members = db.table('group_members').find((m) => m.group_id === id);

  const memberDetails = members.map((m) => {
    const user = db.table('users').findById(m.user_id);
    return {
      id: m.id,
      userId: user?.id || m.user_id,
      fullName: user?.full_name || 'Student',
      email: user?.email,
      avatarUrl: user?.avatar_url,
      college: user?.college,
      branch: user?.branch,
      semester: user?.semester,
      role: m.role,
      joinedAt: m.joined_at,
    };
  });

  res.status(200).json({ success: true, members: memberDetails });
};

export const removeMember = (req, res) => {
  const { id, userId } = req.params;
  const currentMember = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === req.user.id);

  if ((!currentMember || currentMember.role !== 'admin') && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only group administrators can remove members.' });
  }

  db.table('group_members').deleteWhere((m) => m.group_id === id && m.user_id === userId);
  res.status(200).json({ success: true, message: 'Member removed from group.' });
};

export const sendInvitation = (req, res) => {
  const { id } = req.params;
  const { email } = req.body;

  const currentMember = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === req.user.id);
  if ((!currentMember || currentMember.role !== 'admin') && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only group admins can send invitations.' });
  }

  const group = db.table('groups').findById(id);
  const targetUser = db.table('users').findOne((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!targetUser) {
    return res.status(404).json({ success: false, error: 'No registered student found with this email address.' });
  }

  const isAlreadyMember = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === targetUser.id);
  if (isAlreadyMember) {
    return res.status(400).json({ success: false, error: 'User is already a member of this group.' });
  }

  const invitation = db.table('group_invitations').insert({
    group_id: id,
    inviter_id: req.user.id,
    invitee_id: targetUser.id,
    status: 'pending',
  });

  createNotification({
    userId: targetUser.id,
    actorId: req.user.id,
    type: 'group_invite',
    title: 'Study Group Invitation',
    message: `${req.user.full_name} invited you to join "${group.name}".`,
    link: `/groups/${group.id}`,
  });

  res.status(201).json({ success: true, message: `Invitation sent to ${targetUser.full_name}!`, invitation });
};

export const getMyInvitations = (req, res) => {
  const invitations = db.table('group_invitations').find((i) => i.invitee_id === req.user.id && i.status === 'pending');
  const enriched = invitations.map((inv) => {
    const group = db.table('groups').findById(inv.group_id);
    const inviter = db.table('users').findById(inv.inviter_id);
    return {
      ...inv,
      groupName: group?.name || 'Study Group',
      subject: group?.subject,
      inviterName: inviter?.full_name || 'Admin',
    };
  });
  res.status(200).json({ success: true, invitations: enriched });
};

export const respondToInvitation = (req, res) => {
  const { id } = req.params;
  const { action } = req.body; // 'accept' or 'reject'

  const invitation = db.table('group_invitations').findById(id);
  if (!invitation || invitation.invitee_id !== req.user.id) {
    return res.status(404).json({ success: false, error: 'Invitation not found.' });
  }

  if (action === 'accept') {
    db.table('group_invitations').update(id, { status: 'accepted' });
    db.table('group_members').insert({
      group_id: invitation.group_id,
      user_id: req.user.id,
      role: 'member',
    });
    return res.status(200).json({ success: true, message: 'Invitation accepted! Welcome to the group.' });
  } else {
    db.table('group_invitations').update(id, { status: 'rejected' });
    return res.status(200).json({ success: true, message: 'Invitation declined.' });
  }
};

export const requestToJoin = (req, res) => {
  const { id } = req.params;
  const { message } = req.body;

  const group = db.table('groups').findById(id);
  if (!group) return res.status(404).json({ success: false, error: 'Group not found.' });

  const existingMember = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === req.user.id);
  if (existingMember) return res.status(400).json({ success: false, error: 'Already a member.' });

  const existingRequest = db.table('group_join_requests').findOne((r) => r.group_id === id && r.user_id === req.user.id && r.status === 'pending');
  if (existingRequest) return res.status(400).json({ success: false, error: 'You already have a pending join request.' });

  const newRequest = db.table('group_join_requests').insert({
    group_id: id,
    user_id: req.user.id,
    message: message || 'I would like to join this study group.',
    status: 'pending',
  });

  createNotification({
    userId: group.creator_id,
    actorId: req.user.id,
    type: 'join_request',
    title: 'Membership Request',
    message: `${req.user.full_name} requested to join "${group.name}".`,
    link: `/groups/${group.id}?tab=members`,
  });

  res.status(201).json({ success: true, message: 'Join request submitted to group administrator.', request: newRequest });
};

export const getJoinRequests = (req, res) => {
  const { id } = req.params;
  const member = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === req.user.id);
  if ((!member || member.role !== 'admin') && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only admins can view join requests.' });
  }

  const requests = db.table('group_join_requests').find((r) => r.group_id === id && r.status === 'pending');
  const enriched = requests.map((r) => {
    const user = db.table('users').findById(r.user_id);
    return {
      ...r,
      userName: user?.full_name,
      userEmail: user?.email,
      college: user?.college,
      branch: user?.branch,
      semester: user?.semester,
    };
  });

  res.status(200).json({ success: true, requests: enriched });
};

export const respondToJoinRequest = (req, res) => {
  const { id, requestId } = req.params;
  const { action } = req.body; // 'approve' or 'reject'

  const member = db.table('group_members').findOne((m) => m.group_id === id && m.user_id === req.user.id);
  if ((!member || member.role !== 'admin') && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only admins can respond to join requests.' });
  }

  const request = db.table('group_join_requests').findById(requestId);
  if (!request) return res.status(404).json({ success: false, error: 'Request not found.' });

  const group = db.table('groups').findById(id);

  if (action === 'approve') {
    db.table('group_join_requests').update(requestId, { status: 'approved', reviewed_by: req.user.id });
    db.table('group_members').insert({
      group_id: id,
      user_id: request.user_id,
      role: 'member',
    });

    createNotification({
      userId: request.user_id,
      actorId: req.user.id,
      type: 'join_approved',
      title: 'Join Request Approved!',
      message: `Your request to join "${group.name}" was approved!`,
      link: `/groups/${group.id}`,
    });

    res.status(200).json({ success: true, message: 'Member approved and added to group!' });
  } else {
    db.table('group_join_requests').update(requestId, { status: 'rejected', reviewed_by: req.user.id });
    createNotification({
      userId: request.user_id,
      actorId: req.user.id,
      type: 'join_rejected',
      title: 'Join Request Update',
      message: `Your request to join "${group.name}" was not approved at this time.`,
      link: `/groups`,
    });
    res.status(200).json({ success: true, message: 'Join request rejected.' });
  }
};

export default {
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
};

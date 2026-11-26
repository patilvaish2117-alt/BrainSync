import { db } from '../config/db.js';
import { createNotification } from '../utils/notificationHelper.js';
import { dispatchWebhookEvent } from '../services/webhookService.js';

export const getDiscussions = (req, res) => {
  const { id: groupId } = req.params;

  const isMember = db.table('group_members').findOne((m) => m.group_id === groupId && m.user_id === req.user.id);
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Group membership required to view discussions.' });
  }

  const discussions = db.table('discussions').find((d) => d.group_id === groupId);
  discussions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const enriched = discussions.map((d) => {
    const author = db.table('users').findById(d.author_id);
    const replyCount = db.table('discussion_replies').count((r) => r.discussion_id === d.id);
    return {
      ...d,
      authorName: author?.full_name || 'Student',
      authorAvatar: author?.avatar_url,
      replyCount,
    };
  });

  res.status(200).json({ success: true, discussions: enriched });
};

export const createDiscussion = (req, res) => {
  const { id: groupId } = req.params;
  const { title, content } = req.body;

  if (!title || !content) {
    return res.status(400).json({ success: false, error: 'Title and question content are required.' });
  }

  const isMember = db.table('group_members').findOne((m) => m.group_id === groupId && m.user_id === req.user.id);
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only group members can start discussion questions.' });
  }

  const newDiscussion = db.table('discussions').insert({
    group_id: groupId,
    author_id: req.user.id,
    title,
    content,
    is_resolved: false,
    accepted_reply_id: null,
  });

  const author = db.table('users').findById(req.user.id);

  dispatchWebhookEvent('discussion.created', {
    id: newDiscussion.id,
    group_id: groupId,
    title: newDiscussion.title,
    author: author?.full_name || 'Student',
    created_at: newDiscussion.created_at,
  });

  res.status(201).json({
    success: true,
    message: 'Question posted successfully!',
    discussion: {
      ...newDiscussion,
      authorName: author?.full_name,
      authorAvatar: author?.avatar_url,
      replyCount: 0,
    },
  });
};

export const getDiscussionById = (req, res) => {
  const { id } = req.params;
  const discussion = db.table('discussions').findById(id);

  if (!discussion) return res.status(404).json({ success: false, error: 'Discussion not found.' });

  const author = db.table('users').findById(discussion.author_id);
  const replies = db.table('discussion_replies').find((r) => r.discussion_id === id);
  replies.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  const enrichedReplies = replies.map((r) => {
    const replyAuthor = db.table('users').findById(r.author_id);
    return {
      ...r,
      authorName: replyAuthor?.full_name || 'Student',
      authorAvatar: replyAuthor?.avatar_url,
      isAccepted: discussion.accepted_reply_id === r.id,
      isMe: r.author_id === req.user.id,
    };
  });

  res.status(200).json({
    success: true,
    discussion: {
      ...discussion,
      authorName: author?.full_name,
      authorAvatar: author?.avatar_url,
      isAuthor: discussion.author_id === req.user.id,
      replies: enrichedReplies,
    },
  });
};

export const addReply = (req, res) => {
  const { id } = req.params;
  const { content } = req.body;

  if (!content) return res.status(400).json({ success: false, error: 'Reply text cannot be empty.' });

  const discussion = db.table('discussions').findById(id);
  if (!discussion) return res.status(404).json({ success: false, error: 'Discussion thread not found.' });

  const isMember = db.table('group_members').findOne((m) => m.group_id === discussion.group_id && m.user_id === req.user.id);
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'You must be a group member to post replies.' });
  }

  const newReply = db.table('discussion_replies').insert({
    discussion_id: id,
    author_id: req.user.id,
    content,
  });

  if (discussion.author_id !== req.user.id) {
    createNotification({
      userId: discussion.author_id,
      actorId: req.user.id,
      type: 'new_reply',
      title: 'New Reply Received',
      message: `${req.user.full_name} replied to your question: "${discussion.title.substring(0, 40)}..."`,
      link: `/groups/${discussion.group_id}?tab=discussions`,
    });
  }

  const author = db.table('users').findById(req.user.id);

  dispatchWebhookEvent('discussion.created', {
    id: newDiscussion.id,
    group_id: groupId,
    title: newDiscussion.title,
    author: author?.full_name || 'Student',
    created_at: newDiscussion.created_at,
  });

  res.status(201).json({
    success: true,
    message: 'Reply posted!',
    reply: {
      ...newReply,
      authorName: author?.full_name,
      authorAvatar: author?.avatar_url,
      isAccepted: false,
      isMe: true,
    },
  });
};

export const acceptReply = (req, res) => {
  const { id, replyId } = req.params;

  const discussion = db.table('discussions').findById(id);
  if (!discussion) return res.status(404).json({ success: false, error: 'Discussion not found.' });

  if (discussion.author_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Only the question author can accept an answer.' });
  }

  const reply = db.table('discussion_replies').findById(replyId);
  if (!reply || reply.discussion_id !== id) {
    return res.status(400).json({ success: false, error: 'Reply does not belong to this discussion.' });
  }

  const updated = db.table('discussions').update(id, {
    is_resolved: true,
    accepted_reply_id: replyId,
  });

  if (reply.author_id !== req.user.id) {
    createNotification({
      userId: reply.author_id,
      actorId: req.user.id,
      type: 'solution_accepted',
      title: 'Accepted Solution!',
      message: `${req.user.full_name} marked your answer as the solution for "${discussion.title.substring(0, 40)}...".`,
      link: `/groups/${discussion.group_id}?tab=discussions`,
    });
  }

  res.status(200).json({ success: true, message: 'Answer marked as accepted solution!', discussion: updated });
};

export default {
  getDiscussions,
  createDiscussion,
  getDiscussionById,
  addReply,
  acceptReply,
};

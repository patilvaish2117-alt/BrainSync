import { db } from '../config/db.js';

export const getMessages = (req, res) => {
  const { id: groupId } = req.params;

  const isMember = db.table('group_members').findOne((m) => m.group_id === groupId && m.user_id === req.user.id);
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'You must be a member of this study group to view chat.' });
  }

  const messages = db.table('chat_messages').find((m) => m.group_id === groupId);
  // Sort by created_at ascending
  messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

  const enriched = messages.map((m) => {
    const sender = db.table('users').findById(m.sender_id);
    return {
      id: m.id,
      groupId: m.group_id,
      senderId: m.sender_id,
      senderName: sender?.full_name || 'Student',
      senderAvatar: sender?.avatar_url,
      message: m.is_deleted ? 'This message was deleted' : m.message,
      attachmentUrl: m.attachment_url,
      isDeleted: m.is_deleted,
      createdAt: m.created_at,
      isMe: m.sender_id === req.user.id,
    };
  });

  res.status(200).json({ success: true, messages: enriched });
};

export const sendMessage = (req, res) => {
  const { id: groupId } = req.params;
  const { message, attachment_url } = req.body;

  if (!message && !attachment_url) {
    return res.status(400).json({ success: false, error: 'Message content or attachment is required.' });
  }

  const isMember = db.table('group_members').findOne((m) => m.group_id === groupId && m.user_id === req.user.id);
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'You must be a group member to send messages.' });
  }

  const newMessage = db.table('chat_messages').insert({
    group_id: groupId,
    sender_id: req.user.id,
    message: message || '',
    attachment_url: attachment_url || null,
    is_deleted: false,
  });

  const sender = db.table('users').findById(req.user.id);

  res.status(201).json({
    success: true,
    message: {
      id: newMessage.id,
      groupId: newMessage.group_id,
      senderId: newMessage.sender_id,
      senderName: sender?.full_name || 'Student',
      senderAvatar: sender?.avatar_url,
      message: newMessage.message,
      attachmentUrl: newMessage.attachment_url,
      isDeleted: false,
      createdAt: newMessage.created_at,
      isMe: true,
    },
  });
};

export const deleteMessage = (req, res) => {
  const { id: groupId, messageId } = req.params;

  const msg = db.table('chat_messages').findById(messageId);
  if (!msg) return res.status(404).json({ success: false, error: 'Message not found.' });

  const isSender = msg.sender_id === req.user.id;
  const isGroupAdmin = db.table('group_members').findOne((m) => m.group_id === groupId && m.user_id === req.user.id && m.role === 'admin');
  const isPlatformAdmin = req.user.role === 'admin';

  if (!isSender && !isGroupAdmin && !isPlatformAdmin) {
    return res.status(403).json({ success: false, error: 'Permission denied to delete this message.' });
  }

  db.table('chat_messages').update(messageId, { is_deleted: true });
  res.status(200).json({ success: true, message: 'Message deleted successfully.' });
};

export default {
  getMessages,
  sendMessage,
  deleteMessage,
};

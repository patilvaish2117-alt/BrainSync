import fs from 'fs';
import path from 'path';
import { db } from '../config/db.js';
import { createNotification } from '../utils/notificationHelper.js';
import { dispatchWebhookEvent } from '../services/webhookService.js';

export const getResources = (req, res) => {
  const { search, subject, semester, type, resource_type, groupId, group_id, sort } = req.query;
  const userId = req.user?.id;

  let resources = db.table('resources').find();

  const targetGroupId = groupId || group_id;
  if (targetGroupId) {
    resources = resources.filter((r) => r.group_id === targetGroupId);
  }

  if (subject && subject !== 'All' && subject !== 'All Subjects') {
    resources = resources.filter((r) => r.subject.toLowerCase() === subject.toLowerCase());
  }

  if (semester && semester !== 'All' && semester !== 'All Semesters') {
    resources = resources.filter((r) => r.semester === Number(semester));
  }

  const targetType = type || resource_type;
  if (targetType && targetType !== 'All' && targetType !== 'All Types') {
    resources = resources.filter((r) => r.resource_type.toLowerCase() === targetType.toLowerCase());
  }

  if (search) {
    const query = search.toLowerCase();
    resources = resources.filter((r) => r.title.toLowerCase().includes(query) || r.description.toLowerCase().includes(query) || r.subject.toLowerCase().includes(query));
  }

  // Sorting
  if (sort === 'upvotes') {
    resources.sort((a, b) => (b.upvotes_count || 0) - (a.upvotes_count || 0));
  } else if (sort === 'downloads') {
    resources.sort((a, b) => (b.download_count || 0) - (a.download_count || 0));
  } else {
    // Default latest
    resources.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  const enriched = resources.map((r) => {
    const uploader = db.table('users').findById(r.uploader_id);
    const group = r.group_id ? db.table('groups').findById(r.group_id) : null;
    const userVote = userId ? db.table('resource_votes').findOne((v) => v.resource_id === r.id && v.user_id === userId) : null;

    return {
      ...r,
      uploaderName: uploader?.full_name || 'Anonymous Student',
      author_name: uploader?.full_name || 'Anonymous Student',
      uploaderAvatar: uploader?.avatar_url,
      groupName: group?.name || 'Global Library',
      userVote: userVote ? userVote.vote_type : 0,
    };
  });

  res.status(200).json({ success: true, resources: enriched });
};

export const uploadResource = (req, res) => {
  const { title, description, subject, semester, resource_type, group_id, file_name, file_size, file_mime_type, file_url } = req.body;
  const file = req.file || (file_name ? {
    filename: file_name,
    originalname: file_name,
    size: Number(file_size) || 1024,
    mimetype: file_mime_type || 'application/pdf',
  } : null);

  if (!title || !subject) {
    return res.status(400).json({ success: false, error: 'Title and subject are required.' });
  }

  if (!file) {
    return res.status(400).json({ success: false, error: 'Please select a study material file to upload.' });
  }

  if (group_id) {
    const isMember = db.table('group_members').findOne((m) => m.group_id === group_id && m.user_id === req.user.id);
    if (!isMember && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'You must be a group member to upload files to this study group.' });
    }
  }

  const newResource = db.table('resources').insert({
    title,
    description: description || '',
    subject,
    semester: Number(semester) || 1,
    resource_type: resource_type || 'notes',
    storage_path: file.filename,
    file_url: `/uploads/${file.filename}`,
    file_name: file.originalname,
    file_size: file.size,
    file_mime_type: file.mimetype,
    uploader_id: req.user.id,
    group_id: group_id || null,
    download_count: 0,
    upvotes_count: 0,
  });

  // Dispatch webhook event
  dispatchWebhookEvent('resource.created', {
    id: newResource.id,
    title: newResource.title,
    subject: newResource.subject,
    resource_type: newResource.resource_type,
    file_name: newResource.file_name,
    uploader: req.user.full_name,
    file_url: newResource.file_url,
  });

  res.status(201).json({
    success: true,
    message: 'Study resource uploaded successfully!',
    resource: newResource,
  });
};

export const getResourceById = (req, res) => {
  const resource = db.table('resources').findById(req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, error: 'Resource not found.' });
  }

  const uploader = db.table('users').findById(resource.uploader_id);
  const group = resource.group_id ? db.table('groups').findById(resource.group_id) : null;
  const userVote = db.table('resource_votes').findOne((v) => v.resource_id === resource.id && v.user_id === req.user.id);

  res.status(200).json({
    success: true,
    resource: {
      ...resource,
      uploaderName: uploader?.full_name || 'Anonymous Student',
      author_name: uploader?.full_name || 'Anonymous Student',
      uploaderAvatar: uploader?.avatar_url,
      groupName: group?.name || 'Global Library',
      userVote: userVote ? userVote.vote_type : 0,
    },
  });
};

export const deleteResource = (req, res) => {
  const resource = db.table('resources').findById(req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, error: 'Resource not found.' });
  }

  const isUploader = resource.uploader_id === req.user.id;
  const isGroupAdmin = resource.group_id ? db.table('group_members').findOne((m) => m.group_id === resource.group_id && m.user_id === req.user.id && m.role === 'admin') : false;
  const isPlatformAdmin = req.user.role === 'admin';

  if (!isUploader && !isGroupAdmin && !isPlatformAdmin) {
    return res.status(403).json({ success: false, error: 'Permission denied. You cannot delete this resource.' });
  }

  // Delete actual file if exists
  if (resource.storage_path) {
    const filePath = path.resolve('uploads', resource.storage_path);
    if (fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch (e) {
        console.error('File unlink error:', e.message);
      }
    }
  }

  db.table('resources').delete(resource.id);
  db.table('resource_votes').deleteWhere((v) => v.resource_id === resource.id);

  res.status(200).json({ success: true, message: 'Resource deleted successfully.' });
};

export const voteResource = (req, res) => {
  const { id } = req.params;
  const { vote_type } = req.body; // 1, -1, or 0 (remove vote)

  const resource = db.table('resources').findById(id);
  if (!resource) return res.status(404).json({ success: false, error: 'Resource not found.' });

  const existingVote = db.table('resource_votes').findOne((v) => v.resource_id === id && v.user_id === req.user.id);

  if (vote_type === 0 || (existingVote && existingVote.vote_type === vote_type)) {
    // Remove vote
    db.table('resource_votes').deleteWhere((v) => v.resource_id === id && v.user_id === req.user.id);
  } else if (existingVote) {
    // Update vote
    db.table('resource_votes').update(existingVote.id, { vote_type });
  } else {
    // Insert new vote
    db.table('resource_votes').insert({
      resource_id: id,
      user_id: req.user.id,
      vote_type: vote_type === -1 ? -1 : 1,
    });

    if (vote_type === 1 && resource.uploader_id !== req.user.id) {
      createNotification({
        userId: resource.uploader_id,
        actorId: req.user.id,
        type: 'resource_upvote',
        title: 'Resource Upvoted!',
        message: `${req.user.full_name} upvoted your study material "${resource.title}".`,
        link: `/resources/${resource.id}`,
      });
    }
  }

  // Recalculate upvotes_count
  const allVotes = db.table('resource_votes').find((v) => v.resource_id === id);
  const totalScore = allVotes.reduce((sum, v) => sum + v.vote_type, 0);

  const updatedResource = db.table('resources').update(id, { upvotes_count: totalScore });

  const currentVoteRecord = db.table('resource_votes').findOne((v) => v.resource_id === id && v.user_id === req.user.id);

  res.status(200).json({
    success: true,
    upvotes_count: updatedResource.upvotes_count,
    userVote: currentVoteRecord ? currentVoteRecord.vote_type : 0,
  });
};

export const recordDownload = (req, res) => {
  const { id } = req.params;
  const resource = db.table('resources').findById(id);

  if (!resource) return res.status(404).json({ success: false, error: 'Resource not found.' });

  const updated = db.table('resources').update(id, {
    download_count: (resource.download_count || 0) + 1,
  });

  res.status(200).json({
    success: true,
    file_url: updated.file_url,
    file_name: updated.file_name,
    download_count: updated.download_count,
  });
};

export default {
  getResources,
  uploadResource,
  getResourceById,
  deleteResource,
  voteResource,
  recordDownload,
};

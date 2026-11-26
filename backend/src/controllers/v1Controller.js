import { db } from '../config/db.js';
import { dispatchWebhookEvent } from '../services/webhookService.js';
import { explainAcademicConcept, summarizeStudyNotes, generatePracticeQuiz } from '../services/geminiService.js';

/**
 * Standard paginator helper
 */
const paginate = (items, pageQuery, limitQuery) => {
  const page = Math.max(1, parseInt(pageQuery, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(limitQuery, 10) || 10));
  const total = items.length;
  const totalPages = Math.ceil(total / limit) || 1;
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const data = items.slice(startIndex, endIndex);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
};

// -----------------------------------------------------------------------------
// RESOURCES
// -----------------------------------------------------------------------------
export const listV1Resources = (req, res) => {
  const { search, subject, semester, type, resource_type, sort, page, limit } = req.query;
  let resources = db.table('resources').find();

  if (subject && subject !== 'All') {
    resources = resources.filter((r) => r.subject.toLowerCase() === subject.toLowerCase());
  }

  if (semester && semester !== 'All') {
    resources = resources.filter((r) => r.semester === Number(semester));
  }

  const targetType = type || resource_type;
  if (targetType && targetType !== 'All') {
    resources = resources.filter((r) => r.resource_type.toLowerCase() === targetType.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase();
    resources = resources.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.subject.toLowerCase().includes(q)
    );
  }

  if (sort === 'downloads') {
    resources.sort((a, b) => (b.download_count || 0) - (a.download_count || 0));
  } else if (sort === 'upvotes') {
    resources.sort((a, b) => (b.upvotes_count || 0) - (a.upvotes_count || 0));
  } else {
    resources.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  const enriched = resources.map((r) => {
    const uploader = db.table('users').findById(r.uploader_id);
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      subject: r.subject,
      semester: r.semester,
      resource_type: r.resource_type,
      file_url: r.file_url,
      file_name: r.file_name,
      file_size: r.file_size,
      download_count: r.download_count,
      upvotes_count: r.upvotes_count,
      uploader: {
        id: uploader?.id || r.uploader_id,
        full_name: uploader?.full_name || 'Anonymous Student',
        college: uploader?.college,
      },
      created_at: r.created_at,
    };
  });

  const paginated = paginate(enriched, page, limit);

  res.status(200).json({
    success: true,
    ...paginated,
  });
};

export const getV1ResourceById = (req, res) => {
  const resource = db.table('resources').findById(req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, error: 'Resource not found.' });
  }

  const uploader = db.table('users').findById(resource.uploader_id);
  const group = resource.group_id ? db.table('groups').findById(resource.group_id) : null;

  res.status(200).json({
    success: true,
    data: {
      ...resource,
      uploader: {
        id: uploader?.id || resource.uploader_id,
        full_name: uploader?.full_name || 'Anonymous Student',
        college: uploader?.college,
      },
      group: group ? { id: group.id, name: group.name, subject: group.subject } : null,
    },
  });
};

export const createV1Resource = (req, res) => {
  const { title, description, subject, semester, resource_type, file_url, file_name } = req.body;

  if (!title || !subject) {
    return res.status(400).json({
      success: false,
      error: 'Title and subject are required.',
    });
  }

  const newResource = db.table('resources').insert({
    title,
    description: description || '',
    subject,
    semester: Number(semester) || 1,
    resource_type: resource_type || 'notes',
    storage_path: 'api_upload',
    file_url: file_url || '/uploads/sample_virtual_memory_cheatsheet.pdf',
    file_name: file_name || 'document.pdf',
    file_size: 1024000,
    file_mime_type: 'application/pdf',
    uploader_id: req.user.id,
    group_id: null,
    download_count: 0,
    upvotes_count: 0,
  });

  // Webhook event dispatch
  dispatchWebhookEvent('resource.created', {
    id: newResource.id,
    title: newResource.title,
    subject: newResource.subject,
    uploader: req.user.full_name,
    file_url: newResource.file_url,
  });

  res.status(201).json({
    success: true,
    message: 'Resource created successfully via API v1.',
    data: newResource,
  });
};

export const deleteV1Resource = (req, res) => {
  const resource = db.table('resources').findById(req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, error: 'Resource not found.' });
  }

  if (resource.uploader_id !== req.user.id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Permission denied.' });
  }

  db.table('resources').delete(resource.id);
  db.table('resource_votes').deleteWhere((v) => v.resource_id === resource.id);

  res.status(200).json({
    success: true,
    message: 'Resource deleted successfully.',
  });
};

// -----------------------------------------------------------------------------
// GROUPS
// -----------------------------------------------------------------------------
export const listV1Groups = (req, res) => {
  const { search, subject, page, limit } = req.query;
  let groups = db.table('groups').find((g) => !g.is_private);

  if (subject && subject !== 'All') {
    groups = groups.filter((g) => g.subject.toLowerCase() === subject.toLowerCase());
  }

  if (search) {
    const q = search.toLowerCase();
    groups = groups.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q)
    );
  }

  groups.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const enriched = groups.map((g) => {
    const memberCount = db.table('group_members').count((m) => m.group_id === g.id);
    const resourceCount = db.table('resources').count((r) => r.group_id === g.id);
    return {
      id: g.id,
      name: g.name,
      description: g.description,
      subject: g.subject,
      memberCount,
      resourceCount,
      avatar_url: g.avatar_url,
      created_at: g.created_at,
    };
  });

  const paginated = paginate(enriched, page, limit);

  res.status(200).json({
    success: true,
    ...paginated,
  });
};

export const getV1GroupById = (req, res) => {
  const group = db.table('groups').findById(req.params.id);
  if (!group) {
    return res.status(404).json({ success: false, error: 'Study group not found.' });
  }

  const memberCount = db.table('group_members').count((m) => m.group_id === group.id);
  const resourceCount = db.table('resources').count((r) => r.group_id === group.id);
  const discussionCount = db.table('discussions').count((d) => d.group_id === group.id);

  res.status(200).json({
    success: true,
    data: {
      ...group,
      memberCount,
      resourceCount,
      discussionCount,
    },
  });
};

// -----------------------------------------------------------------------------
// STUDY SESSIONS
// -----------------------------------------------------------------------------
export const listV1Sessions = (req, res) => {
  const { page, limit } = req.query;
  const sessions = db.table('study_sessions').find();
  sessions.sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));

  const enriched = sessions.map((s) => {
    const group = db.table('groups').findById(s.group_id);
    const creator = db.table('users').findById(s.creator_id);
    const rsvps = db.table('session_rsvps').find((r) => r.session_id === s.id);

    return {
      id: s.id,
      title: s.title,
      description: s.description,
      scheduled_start: s.scheduled_start,
      duration_minutes: s.duration_minutes,
      meeting_link: s.meeting_link,
      group: group ? { id: group.id, name: group.name, subject: group.subject } : null,
      creator: creator ? { id: creator.id, full_name: creator.full_name } : null,
      attendees_count: rsvps.filter((r) => r.status === 'going').length,
      created_at: s.created_at,
    };
  });

  const paginated = paginate(enriched, page, limit);

  res.status(200).json({
    success: true,
    ...paginated,
  });
};

// -----------------------------------------------------------------------------
// PLATFORM STATS
// -----------------------------------------------------------------------------
export const getV1Stats = (req, res) => {
  const totalUsers = db.table('users').count();
  const totalGroups = db.table('groups').count();
  const totalResources = db.table('resources').count();
  const totalDiscussions = db.table('discussions').count();
  const resources = db.table('resources').find();
  const totalDownloads = resources.reduce((acc, r) => acc + (r.download_count || 0), 0);
  const totalUpvotes = resources.reduce((acc, r) => acc + (r.upvotes_count || 0), 0);

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      totalGroups,
      totalResources,
      totalDiscussions,
      totalDownloads,
      totalUpvotes,
      version: '1.0.0',
      uptime_seconds: process.uptime(),
    },
  });
};

// -----------------------------------------------------------------------------
// AI ENDPOINTS FOR API v1
// -----------------------------------------------------------------------------
export const v1AiExplain = async (req, res, next) => {
  try {
    const { question, subject, context } = req.body;
    if (!question) {
      return res.status(400).json({ success: false, error: 'Question is required.' });
    }
    const result = await explainAcademicConcept({ question, subject, context });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const v1AiSummarize = async (req, res, next) => {
  try {
    const { text, title, subject, target_length } = req.body;
    if (!text || text.length < 20) {
      return res.status(400).json({ success: false, error: 'Text of at least 20 chars required.' });
    }
    const result = await summarizeStudyNotes({ text, title, subject, target_length });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export const v1AiQuiz = async (req, res, next) => {
  try {
    const { topic, subject, count } = req.body;
    if (!topic) {
      return res.status(400).json({ success: false, error: 'Topic is required.' });
    }
    const result = await generatePracticeQuiz({ topic, subject, count });
    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

export default {
  listV1Resources,
  getV1ResourceById,
  createV1Resource,
  deleteV1Resource,
  listV1Groups,
  getV1GroupById,
  listV1Sessions,
  getV1Stats,
  v1AiExplain,
  v1AiSummarize,
  v1AiQuiz,
};

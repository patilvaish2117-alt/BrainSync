import { db } from '../config/db.js';
import { createNotification } from '../utils/notificationHelper.js';
import { dispatchWebhookEvent } from '../services/webhookService.js';

export const getSessions = (req, res) => {
  const { id: groupId } = req.params;

  const sessions = db.table('study_sessions').find((s) => s.group_id === groupId);
  sessions.sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));

  const enriched = sessions.map((s) => {
    const creator = db.table('users').findById(s.creator_id);
    const rsvps = db.table('session_rsvps').find((r) => r.session_id === s.id);
    const myRsvp = rsvps.find((r) => r.user_id === req.user.id);

    return {
      ...s,
      creatorName: creator?.full_name || 'Group Admin',
      attendeeCount: rsvps.filter((r) => r.status === 'going').length,
      interestedCount: rsvps.filter((r) => r.status === 'interested').length,
      myStatus: myRsvp?.status || null,
    };
  });

  res.status(200).json({ success: true, sessions: enriched });
};

export const createSession = (req, res) => {
  const { id: groupId } = req.params;
  const { title, description, scheduled_start, duration_minutes, meeting_link } = req.body;

  if (!title || !scheduled_start) {
    return res.status(400).json({ success: false, error: 'Session title and scheduled start time are required.' });
  }

  const isMember = db.table('group_members').findOne((m) => m.group_id === groupId && m.user_id === req.user.id);
  if (!isMember && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'You must be a group member to schedule study sessions.' });
  }

  const newSession = db.table('study_sessions').insert({
    group_id: groupId,
    creator_id: req.user.id,
    title,
    description: description || '',
    scheduled_start: new Date(scheduled_start).toISOString(),
    duration_minutes: Number(duration_minutes) || 60,
    meeting_link: meeting_link || 'https://meet.google.com/brainsync-study',
    status: 'upcoming',
  });

  // Auto RSVP creator as 'going'
  db.table('session_rsvps').insert({
    session_id: newSession.id,
    user_id: req.user.id,
    status: 'going',
  });

  const group = db.table('groups').findById(groupId);
  const members = db.table('group_members').find((m) => m.group_id === groupId && m.user_id !== req.user.id);

  members.forEach((m) => {
    createNotification({
      userId: m.user_id,
      actorId: req.user.id,
      type: 'session_reminder',
      title: 'New Study Session Scheduled',
      message: `${req.user.full_name} scheduled "${title}" in ${group?.name}.`,
      link: `/groups/${groupId}?tab=sessions`,
    });
  });

  dispatchWebhookEvent('session.scheduled', {
    id: newSession.id,
    group_id: groupId,
    group_name: group?.name || 'Study Group',
    title: newSession.title,
    scheduled_start: newSession.scheduled_start,
    duration_minutes: newSession.duration_minutes,
    meeting_link: newSession.meeting_link,
    creator: req.user.full_name,
  });

  res.status(201).json({
    success: true,
    message: 'Study session scheduled successfully!',
    session: {
      ...newSession,
      creatorName: req.user.full_name,
      attendeeCount: 1,
      interestedCount: 0,
      myStatus: 'going',
    },
  });
};

export const rsvpSession = (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'going', 'interested', or 'none'

  const session = db.table('study_sessions').findById(id);
  if (!session) return res.status(404).json({ success: false, error: 'Session not found.' });

  const existing = db.table('session_rsvps').findOne((r) => r.session_id === id && r.user_id === req.user.id);

  if (status === 'none') {
    if (existing) db.table('session_rsvps').delete(existing.id);
  } else if (existing) {
    db.table('session_rsvps').update(existing.id, { status });
  } else {
    db.table('session_rsvps').insert({
      session_id: id,
      user_id: req.user.id,
      status: status || 'going',
    });
  }

  const allRsvps = db.table('session_rsvps').find((r) => r.session_id === id);

  res.status(200).json({
    success: true,
    myStatus: status === 'none' ? null : status,
    attendeeCount: allRsvps.filter((r) => r.status === 'going').length,
    interestedCount: allRsvps.filter((r) => r.status === 'interested').length,
  });
};

export const getMyUpcomingSessions = (req, res) => {
  const memberships = db.table('group_members').find((m) => m.user_id === req.user.id);
  const myGroupIds = new Set(memberships.map((m) => m.group_id));

  const allSessions = db.table('study_sessions').find((s) => myGroupIds.has(s.group_id));
  const now = new Date();

  const upcoming = allSessions
    .filter((s) => new Date(s.scheduled_start) >= new Date(now.getTime() - 2 * 60 * 60 * 1000)) // within last 2 hours or future
    .sort((a, b) => new Date(a.scheduled_start) - new Date(b.scheduled_start));

  const enriched = upcoming.slice(0, 5).map((s) => {
    const group = db.table('groups').findById(s.group_id);
    const creator = db.table('users').findById(s.creator_id);
    const rsvps = db.table('session_rsvps').find((r) => r.session_id === s.id);
    const myRsvp = rsvps.find((r) => r.user_id === req.user.id);

    return {
      ...s,
      groupName: group?.name || 'Study Group',
      creatorName: creator?.full_name || 'Group Admin',
      attendeeCount: rsvps.filter((r) => r.status === 'going').length,
      interestedCount: rsvps.filter((r) => r.status === 'interested').length,
      myStatus: myRsvp?.status || null,
    };
  });

  res.status(200).json({ success: true, sessions: enriched });
};

export default {
  getSessions,
  createSession,
  rsvpSession,
  getMyUpcomingSessions,
};

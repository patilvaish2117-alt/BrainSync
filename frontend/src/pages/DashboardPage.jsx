import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Users,
  BookOpen,
  Calendar,
  Sparkles,
  Plus,
  KeyRound,
  ArrowRight,
  Clock,
  Video,
  FileText,
  ThumbsUp,
  Download,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import LoadingSpinner from '../components/common/LoadingSpinner';
import GroupCard from '../components/groups/GroupCard';
import CreateGroupModal from '../components/groups/CreateGroupModal';
import JoinByCodeModal from '../components/groups/JoinByCodeModal';
import ResourceCard from '../components/resources/ResourceCard';
import PDFViewerModal from '../components/resources/PDFViewerModal';
import PomodoroWidget from '../components/focus/PomodoroWidget';
import { formatErrorMessage } from '../utils/errorHelper';
import toast from 'react-hot-toast';

export const DashboardPage = () => {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [myGroups, setMyGroups] = useState([]);
  const [recentResources, setRecentResources] = useState([]);
  const [upcomingSessions, setUpcomingSessions] = useState([]);

  // Modals
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isJoinCodeOpen, setIsJoinCodeOpen] = useState(false);
  const [previewResource, setPreviewResource] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [groupsRes, resourcesRes, sessionsRes] = await Promise.all([
        api.get('/groups').catch(() => ({ data: { success: true, groups: [] } })),
        api.get('/resources?limit=4').catch(() => ({ data: { success: true, resources: [] } })),
        api.get('/sessions/my-upcoming').catch(() => ({ data: { success: true, sessions: [] } })),
      ]);

      if (groupsRes?.data?.success && Array.isArray(groupsRes.data.groups)) {
        // Filter groups where current user is a member
        const joined = groupsRes.data.groups.filter((g) => g && g.isMember);
        setMyGroups(joined.length > 0 ? joined : groupsRes.data.groups.slice(0, 3));
      }

      if (resourcesRes?.data?.success && Array.isArray(resourcesRes.data.resources)) {
        setRecentResources(resourcesRes.data.resources || []);
      }

      if (sessionsRes?.data?.success && Array.isArray(sessionsRes.data.sessions)) {
        setUpcomingSessions(sessionsRes.data.sessions || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', formatErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRsvp = async (sessionId, status) => {
    try {
      const res = await api.post(`/sessions/${sessionId}/rsvp`, { status });
      if (res.data?.success) {
        toast.success(status === 'going' ? 'RSVP confirmed! See you there.' : 'Marked as interested.');
        setUpcomingSessions((prev) =>
          prev.map((s) => (s.id === sessionId ? { ...s, myStatus: res.data.myStatus, attendeeCount: res.data.attendeeCount } : s))
        );
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to update RSVP.'));
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center">
        <LoadingSpinner text="Loading your academic workspace..." />
      </div>
    );
  }

  const primaryGroup = myGroups[0];

  const safeUserName =
    typeof user?.full_name === 'object' && user?.full_name !== null
      ? user.full_name.message || user.full_name.code || 'Scholar'
      : user?.full_name || 'Scholar';

  const safeCollege =
    typeof user?.college === 'object' && user?.college !== null
      ? user.college.message || user.college.code || 'University Academic Center'
      : user?.college || 'University Academic Center';

  const safeBranch =
    typeof user?.branch === 'object' && user?.branch !== null
      ? user.branch.message || user.branch.code || 'Computer Science'
      : user?.branch || 'Computer Science';

  const safeSemester =
    typeof user?.semester === 'object' && user?.semester !== null
      ? user.semester.message || user.semester.code || '6'
      : user?.semester || '6';

  const safeReputation =
    typeof user?.reputation_score === 'number'
      ? user.reputation_score
      : 120;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-indigo-200 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
              {safeCollege}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Welcome, {safeUserName}!
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              {safeBranch} &bull; Semester {safeSemester} &bull; Synchronize notes, start focus sprints, and prepare for finals.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setIsCreateGroupOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-indigo-900 font-bold text-xs sm:text-sm shadow-md hover:bg-slate-100 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-indigo-600" /> Create Group
            </button>
            <button
              onClick={() => setIsJoinCodeOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs sm:text-sm backdrop-blur-md transition-all cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-indigo-300" /> Join via Code
            </button>
          </div>
        </div>

        {/* Quick Stats Grid Inside Header */}
        <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-2">
            <p className="text-2xl font-black text-white">{myGroups.length}</p>
            <p className="text-[11px] font-medium text-slate-300 uppercase tracking-wider mt-0.5">My Groups</p>
          </div>
          <div className="p-2">
            <p className="text-2xl font-black text-indigo-300">{recentResources.length}</p>
            <p className="text-[11px] font-medium text-slate-300 uppercase tracking-wider mt-0.5">Available Notes</p>
          </div>
          <div className="p-2">
            <p className="text-2xl font-black text-emerald-400">{upcomingSessions.length}</p>
            <p className="text-[11px] font-medium text-slate-300 uppercase tracking-wider mt-0.5">Live Sessions</p>
          </div>
          <div className="p-2">
            <p className="text-2xl font-black text-amber-300">{safeReputation}</p>
            <p className="text-[11px] font-medium text-slate-300 uppercase tracking-wider mt-0.5">Study Karma</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Left (2 Cols) & Right (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-8">
          {/* Active Study Groups */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600" /> My Study Circles
                </h2>
                <p className="text-xs text-slate-500">Collaborative subject spaces you participate in</p>
              </div>
              <Link
                to="/groups"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
              >
                Browse All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {myGroups.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
                <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">You haven't joined any groups yet</p>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Explore open course groups or enter a private invite code.
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => setIsJoinCodeOpen(true)}
                    className="px-4 py-2 text-xs font-bold bg-indigo-50 text-indigo-700 rounded-xl hover:bg-indigo-100 cursor-pointer"
                  >
                    Enter Invite Code
                  </button>
                  <Link
                    to="/groups"
                    className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
                  >
                    Find Groups
                  </Link>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myGroups.map((group) => (
                  <GroupCard key={group.id} group={group} onJoin={fetchDashboardData} />
                ))}
              </div>
            )}
          </div>

          {/* Recent Resources Shared */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" /> Recent Academic Notes & Resources
                </h2>
                <p className="text-xs text-slate-500">Peer verified lecture notes, cheatsheets & question banks</p>
              </div>
              <Link
                to="/resources"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
              >
                View Repository <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {recentResources.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
                <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">No resources shared yet</p>
                <p className="text-xs text-slate-500 mt-1 mb-4">Be the first to contribute lecture notes!</p>
                <Link
                  to="/resources/upload"
                  className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 inline-block"
                >
                  Upload First Note
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recentResources.map((res) => (
                  <ResourceCard key={res.id} resource={res} onPreview={(r) => setPreviewResource(r)} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Focus Timer & Live Sessions */}
        <div className="space-y-6">
          {/* Synchronized Focus Timer Widget */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" /> Synced Focus Room
              </h3>
              {primaryGroup && (
                <span className="text-[11px] font-bold text-indigo-600 truncate max-w-[140px]">
                  {typeof primaryGroup.name === 'object' ? primaryGroup.name?.message || 'Study Circle' : primaryGroup.name}
                </span>
              )}
            </div>
            {primaryGroup ? (
              <PomodoroWidget groupId={primaryGroup.id} />
            ) : (
              <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center">
                <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-600">Join a study group to activate synchronized Pomodoro focus cycles with classmates.</p>
              </div>
            )}
          </div>

          {/* Upcoming Live Study Sessions Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" /> Upcoming Study Sessions
              </h3>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                {upcomingSessions.length} Scheduled
              </span>
            </div>

            {upcomingSessions.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No upcoming sessions scheduled right now. Open your group workspace to schedule one!
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingSessions.map((session) => {
                  const safeTitle = typeof session.title === 'object' ? session.title?.message || 'Study Session' : session.title;
                  const safeGroupName = typeof session.groupName === 'object' ? session.groupName?.message || 'Study Group' : session.groupName;
                  const safeDuration = typeof session.duration_minutes === 'object' ? 60 : session.duration_minutes || 60;

                  return (
                    <div
                      key={session.id}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-indigo-200 transition-all space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">{safeTitle}</h4>
                          <p className="text-[11px] text-indigo-600 font-semibold">{safeGroupName}</p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 shrink-0">
                          {safeDuration}m
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-500 flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{new Date(session.scheduled_start).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Users className="w-3.5 h-3.5" />
                          <span>{session.attendeeCount || 0} attending</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {session.meeting_link && (
                            <a
                              href={session.meeting_link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold"
                            >
                              <Video className="w-3 h-3" /> Meet
                            </a>
                          )}

                          <button
                            onClick={() => handleRsvp(session.id, session.myStatus === 'going' ? 'none' : 'going')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              session.myStatus === 'going'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-white border border-slate-300 text-slate-700 hover:border-slate-400'
                            }`}
                          >
                            {session.myStatus === 'going' ? '✓ Going' : '+ RSVP'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onCreated={() => {
          setIsCreateGroupOpen(false);
          fetchDashboardData();
        }}
      />

      <JoinByCodeModal
        isOpen={isJoinCodeOpen}
        onClose={() => setIsJoinCodeOpen(false)}
        onJoined={() => {
          setIsJoinCodeOpen(false);
          fetchDashboardData();
        }}
      />

      <PDFViewerModal
        isOpen={Boolean(previewResource)}
        onClose={() => setPreviewResource(null)}
        resource={previewResource}
      />
    </div>
  );
};

export default DashboardPage;

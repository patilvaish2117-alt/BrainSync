import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { formatErrorMessage } from '../utils/errorHelper';
import {
  Users,
  BookOpen,
  MessageSquare,
  Clock,
  Calendar,
  Shield,
  Copy,
  Check,
  Plus,
  Lock,
  Unlock,
  Video,
  FileText,
  AlertCircle,
  HelpCircle,
  Share2,
  UserCheck,
  LogOut,
  Send,
} from 'lucide-react';
import LoadingSpinner from '../components/common/LoadingSpinner';
import Badge from '../components/common/Badge';
import ChatWindow from '../components/chat/ChatWindow';
import PomodoroWidget from '../components/focus/PomodoroWidget';
import ResourceCard from '../components/resources/ResourceCard';
import PDFViewerModal from '../components/resources/PDFViewerModal';
import DiscussionThreadCard from '../components/discussions/DiscussionThreadCard';
import CreateSessionModal from '../components/sessions/CreateSessionModal';
import Modal from '../components/common/Modal';
import toast from 'react-hot-toast';

export const GroupWorkspacePage = () => {
  const { id: groupId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const { user } = useAuth();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  // Tab Data
  const [resources, setResources] = useState([]);
  const [discussions, setDiscussions] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [members, setMembers] = useState([]);

  // Modals & Forms
  const [previewResource, setPreviewResource] = useState(null);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [questionData, setQuestionData] = useState({ title: '', content: '', tags: '' });
  const [submittingQuestion, setSubmittingQuestion] = useState(false);

  // Invite Modal
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);

  const fetchGroupDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/groups/${groupId}`);
      if (res.data.success) {
        setGroup(res.data.group);
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to load group details.'));
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async () => {
    if (!groupId) return;
    try {
      if (activeTab === 'resources') {
        const res = await api.get('/resources', { params: { group_id: groupId } });
        if (res.data.success) setResources(res.data.resources || []);
      } else if (activeTab === 'discussions') {
        const res = await api.get(`/groups/${groupId}/discussions`);
        if (res.data.success) setDiscussions(res.data.discussions || []);
      } else if (activeTab === 'sessions') {
        const res = await api.get(`/groups/${groupId}/sessions`);
        if (res.data.success) setSessions(res.data.sessions || []);
      } else if (activeTab === 'members') {
        const res = await api.get(`/groups/${groupId}/members`);
        if (res.data.success) setMembers(res.data.members || []);
      }
    } catch (err) {
      console.error('Failed to fetch tab data:', err);
    }
  };

  useEffect(() => {
    fetchGroupDetails();
  }, [groupId]);

  useEffect(() => {
    fetchTabData();
  }, [groupId, activeTab]);

  const handleCopyInviteCode = () => {
    if (!group?.invite_code) return;
    navigator.clipboard.writeText(group.invite_code);
    setCopiedCode(true);
    toast.success('Invite code copied to clipboard!');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleJoinPublic = async () => {
    try {
      const res = await api.post(`/groups/${groupId}/join`);
      if (res.data.success) {
        toast.success('You have joined this study circle!');
        fetchGroupDetails();
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to join group.'));
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this study group?')) return;
    try {
      const res = await api.post(`/groups/${groupId}/leave`);
      if (res.data.success) {
        toast.success('You have left the group.');
        fetchGroupDetails();
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to leave group.'));
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    if (!questionData.title.trim() || !questionData.content.trim()) {
      toast.error('Please enter both title and question content.');
      return;
    }

    try {
      setSubmittingQuestion(true);
      const tagsArray = questionData.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await api.post(`/groups/${groupId}/discussions`, {
        title: questionData.title.trim(),
        content: questionData.content.trim(),
        tags: tagsArray,
      });

      if (res.data.success) {
        toast.success('Question posted to group discussion board!');
        setDiscussions((prev) => [res.data.discussion, ...prev]);
        setIsAskModalOpen(false);
        setQuestionData({ title: '', content: '', tags: '' });
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to post question.'));
    } finally {
      setSubmittingQuestion(false);
    }
  };

  const handleSendInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    try {
      setInviting(true);
      const res = await api.post(`/groups/${groupId}/invitations`, { email: inviteEmail.trim(), role: 'member' });
      if (res.data.success) {
        toast.success(`Invitation recorded for ${inviteEmail.trim()}!`);
        setIsInviteModalOpen(false);
        setInviteEmail('');
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to send invite.'));
    } finally {
      setInviting(false);
    }
  };

  const handleRsvp = async (sessionId, status) => {
    try {
      const res = await api.post(`/sessions/${sessionId}/rsvp`, { status });
      if (res.data.success) {
        toast.success(status === 'going' ? 'RSVP confirmed!' : 'RSVP updated.');
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? { ...s, myStatus: res.data.myStatus, attendeeCount: res.data.attendeeCount, interestedCount: res.data.interestedCount }
              : s
          )
        );
      }
    } catch (err) {
      toast.error(formatErrorMessage(err, 'Failed to record RSVP.'));
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex items-center justify-center">
        <LoadingSpinner text="Opening study room..." />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">Study Group Not Found</h2>
        <p className="text-xs text-slate-500 mt-1 mb-4">
          This study circle might have been deleted or the link is invalid.
        </p>
        <Link
          to="/groups"
          className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700"
        >
          Return to Groups Directory
        </Link>
      </div>
    );
  }

  const tabs = [
    { key: 'overview', label: 'Overview', icon: BookOpen },
    { key: 'resources', label: 'Notes & Files', icon: FileText, count: group.resourceCount },
    { key: 'chat', label: 'Live Chat', icon: MessageSquare },
    { key: 'pomodoro', label: 'Focus Room', icon: Clock },
    { key: 'discussions', label: 'Q&A Forum', icon: HelpCircle, count: group.discussionCount },
    { key: 'sessions', label: 'Live Sessions', icon: Calendar },
    { key: 'members', label: 'Members', icon: Users, count: group.memberCount },
  ];

  return (
    <div className="space-y-6">
      {/* Group Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{typeof group.subject === 'object' ? group.subject?.message || '' : (group.subject || '')}</Badge>
              {group.is_private ? (
                <span className="flex items-center gap-1 text-amber-700 font-semibold bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 text-xs">
                  <Lock className="w-3.5 h-3.5" /> Private Circle
                </span>
              ) : (
                <span className="flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 text-xs">
                  <Unlock className="w-3.5 h-3.5" /> Open Access
                </span>
              )}

              {group.userRole === 'admin' && (
                <span className="flex items-center gap-1 text-indigo-700 font-bold bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200 text-xs">
                  <Shield className="w-3.5 h-3.5" /> You are Group Admin
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {typeof group.name === 'object' ? group.name?.message || '' : (group.name || '')}
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {typeof group.description === 'object' ? group.description?.message || '' : (group.description || 'Welcome to our semester group! Share notes, ask questions, and sync study sessions.')}
            </p>
          </div>

          {/* Quick Actions & Membership Pill */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {group.invite_code && (
              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider pl-2">
                  Code:
                </span>
                <code className="font-mono text-xs font-bold text-indigo-700 px-2 py-1 bg-white rounded-lg border border-slate-200">
                  {group.invite_code}
                </code>
                <button
                  onClick={handleCopyInviteCode}
                  title="Copy Invite Code"
                  className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}

            {!group.isMember ? (
              <button
                onClick={handleJoinPublic}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Join This Group
              </button>
            ) : (
              <button
                onClick={handleLeaveGroup}
                title="Leave Group"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-all cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Leave
              </button>
            )}
          </div>
        </div>

        {/* Tab Navigation Navigation Bar */}
        <div className="mt-8 pt-4 border-t border-slate-100 flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setSearchParams({ tab: tab.key })}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && tab.count > 0 && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? 'bg-indigo-700 text-indigo-100' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-indigo-600" /> Group Guidelines & Syllabus Focus
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Welcome to the <strong>{typeof group.name === 'object' ? group.name?.message || '' : (group.name || '')}</strong> study circle. Use the tabs above to engage in live chat,
                start synchronized Pomodoro focus sprints with peers, share and preview exam cheatsheets, and solve homework questions.
              </p>
              <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-2 text-xs text-indigo-900">
                <p className="font-bold">Study Space Ground Rules:</p>
                <ul className="list-disc pl-4 space-y-1 text-indigo-800 text-[11px]">
                  <li>Upload clear, high-resolution notes and cite professor/course materials responsibly.</li>
                  <li>In the Q&A forum, mark the best answer as the "Accepted Solution" to award karma points.</li>
                  <li>Respect focus periods during shared Pomodoro sprints.</li>
                </ul>
              </div>
            </div>

            {/* Quick Shortcuts */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <button
                onClick={() => setSearchParams({ tab: 'chat' })}
                className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 text-left transition-all group"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-slate-800">Live Chat</p>
                <p className="text-[11px] text-slate-500">Message classmates</p>
              </button>

              <button
                onClick={() => setSearchParams({ tab: 'pomodoro' })}
                className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-emerald-300 text-left transition-all group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <Clock className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-slate-800">Focus Room</p>
                <p className="text-[11px] text-slate-500">25m sync sprints</p>
              </button>

              <button
                onClick={() => setSearchParams({ tab: 'resources' })}
                className="p-4 bg-white rounded-2xl border border-slate-200 hover:border-violet-300 text-left transition-all group col-span-2 sm:col-span-1"
              >
                <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <FileText className="w-4 h-4" />
                </div>
                <p className="text-xs font-bold text-slate-800">Shared Files</p>
                <p className="text-[11px] text-slate-500">PDFs & cheatsheets</p>
              </button>
            </div>
          </div>

          {/* Right Column: Quick Pomodoro & Invite */}
          <div className="space-y-6">
            <PomodoroWidget groupId={groupId} />

            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-indigo-600" /> Invite Classmates
              </h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Invite friends via email or share the private room code:
              </p>
              <button
                onClick={() => setIsInviteModalOpen(true)}
                className="w-full py-2 px-3 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
              >
                Send Direct Email Invite
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Resources */}
      {activeTab === 'resources' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Study Notes & Course Documents ({resources.length})
            </h3>
            <Link
              to={`/resources/upload?group_id=${groupId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs"
            >
              <Plus className="w-4 h-4" /> Upload Document
            </Link>
          </div>

          {resources.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No notes uploaded to this group yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Upload your lecture summary or question paper to help your classmates.
              </p>
              <Link
                to={`/resources/upload?group_id=${groupId}`}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 inline-block"
              >
                Upload First File
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {resources.map((res) => (
                <ResourceCard key={res.id} resource={res} onPreview={(r) => setPreviewResource(r)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Live Chat */}
      {activeTab === 'chat' && (
        <div className="h-[600px] bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <ChatWindow groupId={groupId} />
        </div>
      )}

      {/* Tab 4: Focus Room */}
      {activeTab === 'pomodoro' && (
        <div className="max-w-xl mx-auto py-6">
          <div className="text-center mb-6">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Synchronized Focus Timer</h3>
            <p className="text-xs text-slate-500 mt-1">
              Every member in this circle shares the same timer ticks and break intervals.
            </p>
          </div>
          <PomodoroWidget groupId={groupId} />
        </div>
      )}

      {/* Tab 5: Q&A Discussions */}
      {activeTab === 'discussions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Peer Q&A Discussions ({discussions.length})
              </h3>
              <p className="text-xs text-slate-500">
                Ask tough conceptual questions, collaborate on answers, and earn study karma.
              </p>
            </div>
            <button
              onClick={() => setIsAskModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Ask a Question
            </button>
          </div>

          {discussions.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <HelpCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No questions asked yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Stuck on a tricky assignment problem? Ask your study group!
              </p>
              <button
                onClick={() => setIsAskModalOpen(true)}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 cursor-pointer"
              >
                Post the First Question
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {discussions.map((d) => (
                <DiscussionThreadCard
                  key={d.id}
                  discussion={d}
                  currentUserId={user?.id}
                  onRefresh={fetchTabData}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: Live Sessions */}
      {activeTab === 'sessions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Scheduled Study Sessions ({sessions.length})
              </h3>
              <p className="text-xs text-slate-500">Live review calls and exam preparation sprints</p>
            </div>
            <button
              onClick={() => setIsSessionModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Schedule Session
            </button>
          </div>

          {sessions.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No study sessions scheduled yet</p>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Schedule a group review call with a Google Meet link.
              </p>
              <button
                onClick={() => setIsSessionModalOpen(true)}
                className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 cursor-pointer"
              >
                Schedule Study Session
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-slate-900 leading-snug">{s.title}</h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 shrink-0">
                        {s.duration_minutes} min
                      </span>
                    </div>

                    {s.description && (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{s.description}</p>
                    )}

                    <div className="pt-2 text-xs text-slate-500 space-y-1">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {new Date(s.scheduled_start).toLocaleString([], { dateStyle: 'full', timeStyle: 'short' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>Host: {s.creatorName} &bull; {s.attendeeCount || 0} attending</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    {s.meeting_link ? (
                      <a
                        href={s.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                      >
                        <Video className="w-3.5 h-3.5" /> Join Meet Call
                      </a>
                    ) : (
                      <div />
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleRsvp(s.id, s.myStatus === 'going' ? 'none' : 'going')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          s.myStatus === 'going'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {s.myStatus === 'going' ? '✓ Attending' : 'RSVP Going'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 7: Members */}
      {activeTab === 'members' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900">
              Active Circle Roster ({members.length})
            </h3>
            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Invite Member
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Student Name</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Major & Sem</th>
                    <th className="px-5 py-3">Reputation</th>
                    <th className="px-5 py-3 text-right">Joined Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50/50">
                      <td className="px-5 py-3.5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-violet-500 text-white flex items-center justify-center font-bold text-xs">
                          {m.fullName?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{m.fullName}</p>
                          <p className="text-[11px] text-slate-400">{m.email}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            m.role === 'admin'
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {m.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {m.branch || 'Engineering'} &bull; Sem {m.semester || '6'}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-indigo-600">
                        {m.reputationScore || 100} karma
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-400">
                        {new Date(m.joinedAt || Date.now()).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Session Modal */}
      <CreateSessionModal
        isOpen={isSessionModalOpen}
        onClose={() => setIsSessionModalOpen(false)}
        groupId={groupId}
        onSessionCreated={(newSession) => {
          setSessions((prev) => [newSession, ...prev]);
        }}
      />

      {/* PDF Document Preview Modal */}
      <PDFViewerModal
        isOpen={Boolean(previewResource)}
        onClose={() => setPreviewResource(null)}
        resource={previewResource}
      />

      {/* Ask Question Modal */}
      <Modal
        isOpen={isAskModalOpen}
        onClose={() => setIsAskModalOpen(false)}
        title="Ask Question to Study Group"
      >
        <form onSubmit={handleAskQuestion} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Question Title *
            </label>
            <input
              type="text"
              value={questionData.title}
              onChange={(e) => setQuestionData({ ...questionData, title: e.target.value })}
              placeholder="e.g. How does Two-Phase Locking avoid cascading aborts?"
              required
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Detailed Problem Description *
            </label>
            <textarea
              value={questionData.content}
              onChange={(e) => setQuestionData({ ...questionData, content: e.target.value })}
              placeholder="Provide background, what you have tried, relevant equations or formulas..."
              rows={4}
              required
              className="w-full p-3 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={questionData.tags}
              onChange={(e) => setQuestionData({ ...questionData, tags: e.target.value })}
              placeholder="e.g. Concurrency, ACID, DBMS"
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsAskModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingQuestion}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Post Question
            </button>
          </div>
        </form>
      </Modal>

      {/* Send Email Invite Modal */}
      <Modal
        isOpen={isInviteModalOpen}
        onClose={() => setIsInviteModalOpen(false)}
        title="Invite Peer to Study Circle"
      >
        <form onSubmit={handleSendInvite} className="space-y-4">
          <p className="text-xs text-slate-500">
            Send an invitation to a classmate's email. They will receive access to join <strong>{typeof group.name === 'object' ? group.name?.message || '' : (group.name || '')}</strong>.
          </p>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Classmate Email Address
            </label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="e.g. classmate@college.edu"
              required
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsInviteModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={inviting}
              className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
            >
              Send Invitation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default GroupWorkspacePage;

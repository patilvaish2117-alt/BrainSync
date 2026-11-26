import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  User,
  GraduationCap,
  Building2,
  BookOpen,
  Award,
  Settings,
  Users,
  FileText,
  ThumbsUp,
  Download,
  Calendar,
} from 'lucide-react';
import LoadingSpinner from '../components/common/LoadingSpinner';
import GroupCard from '../components/groups/GroupCard';
import ResourceCard from '../components/resources/ResourceCard';
import PDFViewerModal from '../components/resources/PDFViewerModal';

export const ProfilePage = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [myGroups, setMyGroups] = useState([]);
  const [myResources, setMyResources] = useState([]);
  const [previewResource, setPreviewResource] = useState(null);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      const [groupsRes, resourcesRes] = await Promise.all([
        api.get('/groups'),
        api.get('/resources'),
      ]);

      if (groupsRes.data.success) {
        setMyGroups(groupsRes.data.groups.filter((g) => g.isMember));
      }

      if (resourcesRes.data.success) {
        setMyResources(resourcesRes.data.resources.filter((r) => r.uploader_id === user?.id));
      }
    } catch (err) {
      console.error('Failed to load user profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserData();
  }, [user]);

  if (loading) {
    return (
      <div className="py-20 flex items-center justify-center">
        <LoadingSpinner text="Loading student academic profile..." />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Profile Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center text-3xl font-black shadow-lg shadow-indigo-500/20">
              {typeof user?.full_name === 'string' ? user.full_name.charAt(0) : 'U'}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  {typeof user?.full_name === 'object' ? user.full_name?.message || '' : (user?.full_name || '')}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
                  {user?.role === 'admin' ? 'Platform Admin' : 'Student'}
                </span>
              </div>
              <p className="text-xs text-slate-500">{typeof user?.email === 'object' ? user.email?.message || '' : (user?.email || '')}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-600 pt-2">
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  {typeof user?.college === 'object' ? user.college?.message || '' : (user?.college || 'Academic Campus')}
                </span>
                <span>&bull;</span>
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                  {typeof user?.branch === 'object' ? user.branch?.message || '' : (user?.branch || 'Computer Science')} (Sem {typeof user?.semester === 'object' ? user.semester?.message || '' : (user?.semester || '6')})
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/settings"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl transition-all"
            >
              <Settings className="w-4 h-4" /> Edit Profile
            </Link>
          </div>
        </div>

        {/* Reputation and Contribution Counter */}
        <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-2">
            <p className="text-2xl font-black text-indigo-600">{user?.reputation_score || 120}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Study Karma</p>
          </div>
          <div className="p-2">
            <p className="text-2xl font-black text-slate-800">{myGroups.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Enrolled Circles</p>
          </div>
          <div className="p-2">
            <p className="text-2xl font-black text-slate-800">{myResources.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Notes Shared</p>
          </div>
          <div className="p-2">
            <p className="text-2xl font-black text-emerald-600">
              {myResources.reduce((acc, r) => acc + (r.upvotes_count || 0), 0)}
            </p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total Upvotes Received</p>
          </div>
        </div>
      </div>

      {/* Enrolled Circles */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <Users className="w-5 h-5 text-indigo-600" /> My Study Circles ({myGroups.length})
        </h2>
        {myGroups.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500">You have not joined any study groups yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myGroups.map((g) => (
              <GroupCard key={g.id} group={g} onJoin={fetchUserData} />
            ))}
          </div>
        )}
      </div>

      {/* Contributed Notes */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-600" /> Contributed Documents & Notes ({myResources.length})
        </h2>
        {myResources.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
            <p className="text-xs text-slate-500 mb-3">You haven't contributed any notes yet.</p>
            <Link
              to="/resources/upload"
              className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 inline-block"
            >
              Upload First Note
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myResources.map((res) => (
              <ResourceCard key={res.id} resource={res} onPreview={(r) => setPreviewResource(r)} />
            ))}
          </div>
        )}
      </div>

      <PDFViewerModal
        isOpen={Boolean(previewResource)}
        onClose={() => setPreviewResource(null)}
        resource={previewResource}
      />
    </div>
  );
};

export default ProfilePage;

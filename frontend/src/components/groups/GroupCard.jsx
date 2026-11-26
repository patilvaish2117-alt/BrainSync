import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Lock, Unlock, ArrowRight, BookOpen } from 'lucide-react';
import Badge from '../common/Badge';

export const GroupCard = ({ group, onJoin }) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs hover:shadow-md hover:border-slate-200 transition-all flex flex-col justify-between group">
      <div>
        {/* Header Badges */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge variant="primary">{group.subject}</Badge>
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            {group.is_private ? (
              <span className="flex items-center gap-1 text-amber-600 font-semibold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 text-[11px]">
                <Lock className="w-3 h-3" /> Private
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[11px]">
                <Unlock className="w-3 h-3" /> Public
              </span>
            )}
          </div>
        </div>

        {/* Group Name & Description */}
        <Link to={`/groups/${group.id}`} className="block">
          <h3 className="font-bold text-base text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1 mb-1.5">
            {group.name}
          </h3>
        </Link>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
          {group.description || 'No description provided for this study group.'}
        </p>
      </div>

      {/* Footer Info & Action */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs text-slate-400 font-medium">
          <span className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> {group.memberCount || 1} members
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" /> {group.resourceCount || 0} notes
          </span>
        </div>

        {group.isMember ? (
          <Link
            to={`/groups/${group.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50/70 hover:bg-indigo-100/70 px-3 py-1.5 rounded-xl transition-colors"
          >
            Enter Hub <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        ) : (
          <button
            onClick={() => onJoin(group)}
            className="inline-flex items-center gap-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 rounded-xl shadow-xs transition-colors"
          >
            {group.is_private ? 'Request' : 'Join'}
          </button>
        )}
      </div>
    </div>
  );
};

export default GroupCard;

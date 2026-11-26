import React, { useState } from 'react';
import { ThumbsUp, Download, Eye, FileText, Calendar, BookOpen } from 'lucide-react';
import Badge from '../common/Badge';
import api from '../../services/api';
import toast from 'react-hot-toast';

export const ResourceCard = ({ resource, onPreview }) => {
  const [upvotesCount, setUpvotesCount] = useState(resource.upvotes_count || 0);
  const [userVote, setUserVote] = useState(resource.userVote || 0);
  const [downloadCount, setDownloadCount] = useState(resource.download_count || 0);
  const [voting, setVoting] = useState(false);

  const handleVote = async (e) => {
    e.preventDefault();
    if (voting) return;

    const newVoteType = userVote === 1 ? 0 : 1;
    setVoting(true);

    try {
      const { data } = await api.post(`/resources/${resource.id}/vote`, {
        vote_type: newVoteType,
      });
      if (data.success) {
        setUpvotesCount(data.upvotes_count);
        setUserVote(data.userVote);
      }
    } catch (err) {
      toast.error('Failed to register vote.');
    } finally {
      setVoting(false);
    }
  };

  const handleDownload = async () => {
    try {
      const { data } = await api.post(`/resources/${resource.id}/download`);
      if (data.success) {
        setDownloadCount(data.download_count);
        // Trigger browser download
        const link = document.createElement('a');
        link.href = data.file_url;
        link.download = data.file_name || 'download';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('Download started!');
      }
    } catch (err) {
      toast.error('Download failed.');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '1.2 MB';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs hover:shadow-md hover:border-slate-200 transition-all flex flex-col justify-between">
      <div>
        {/* Category & Semester */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge variant="purple">{resource.subject}</Badge>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full uppercase">
              Sem {resource.semester}
            </span>
            <Badge variant="default" className="capitalize">
              {resource.resource_type?.replace('_', ' ')}
            </Badge>
          </div>
        </div>

        {/* Title */}
        <h3 className="font-bold text-base text-slate-900 line-clamp-2 mb-1.5 leading-snug">
          {resource.title}
        </h3>

        {/* Description */}
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-4">
          {resource.description || 'Verified academic resource and notes uploaded by peer student.'}
        </p>
      </div>

      {/* Metadata & Actions */}
      <div className="pt-3 border-t border-slate-100 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="truncate max-w-[150px]">By {resource.uploaderName || 'Student'}</span>
          <span>{formatFileSize(resource.file_size)}</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          {/* Vote Button */}
          <button
            onClick={handleVote}
            disabled={voting}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              userVote === 1
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
            title="Upvote resource"
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${userVote === 1 ? 'fill-current' : ''}`} />
            <span>{upvotesCount}</span>
          </button>

          {/* Action Buttons: Preview & Download */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onPreview(resource)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              title="Preview in browser"
            >
              <Eye className="w-3.5 h-3.5 text-slate-500" />
              <span>Preview</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-xs"
              title={`Download (${downloadCount} downloads)`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloadCount}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResourceCard;

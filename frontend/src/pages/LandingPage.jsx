import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  Timer,
  FileText,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  DownloadCloud,
  Award,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage = () => {
  const { user } = useAuth();

  const features = [
    {
      icon: Users,
      title: 'Course-Centric Study Groups',
      description:
        'Create and join private or open study circles tailored to your semester subjects. Share invite codes with classmates effortlessly.',
      badge: 'Collaboration',
      color: 'from-blue-500 to-indigo-600',
    },
    {
      icon: Timer,
      title: 'Synchronized Pomodoro Timer',
      description:
        'Stay accountable with a shared group focus timer. Work together during 25-minute sprints with automatic chime synchronization.',
      badge: 'Focus',
      color: 'from-emerald-500 to-teal-600',
    },
    {
      icon: FileText,
      title: 'Peer-Reviewed Academic Repository',
      description:
        'Upload and explore lecture notes, cheatsheets, and question papers. Instant in-browser PDF preview and community voting.',
      badge: 'Resources',
      color: 'from-violet-500 to-purple-600',
    },
    {
      icon: MessageSquare,
      title: 'Q&A Discussions & Live Chat',
      description:
        'Ask conceptual questions, discuss assignments, and reward classmates by accepting verified answers as the accepted solution.',
      badge: 'Community',
      color: 'from-amber-500 to-orange-600',
    },
  ];

  const stats = [
    { label: 'Active Study Circles', value: '50+' },
    { label: 'Verified Resources', value: '350+' },
    { label: 'Study Hours Synced', value: '1,200+' },
    { label: 'Student Satisfaction', value: '99.4%' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-slate-900">
              Brain<span className="text-indigo-600">Sync</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm shadow-indigo-600/20"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-indigo-600 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] rounded-xl transition-all shadow-sm shadow-indigo-600/20"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-b from-indigo-100/70 via-violet-50/50 to-transparent blur-3xl -z-10 rounded-full pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            Empowering Modern University Study Circles
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight max-w-4xl mx-auto leading-tight sm:leading-tight lg:leading-[1.15]">
            Where ambitious students <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">sync minds</span> and excel together.
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            BrainSync brings your coursework, study partners, notes repository, and synchronized Pomodoro focus timer into one seamless academic workspace.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={user ? "/dashboard" : "/register"}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-bold text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 rounded-xl shadow-lg shadow-indigo-600/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
            >
              Start Studying Today
              <ArrowRight className="w-5 h-5" />
            </Link>

            <Link
              to="/groups"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 text-base font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl shadow-xs transition-all hover:border-slate-300"
            >
              <Users className="w-5 h-5 text-indigo-600" />
              Explore Study Groups
            </Link>
          </div>

          {/* Key Value Badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-y-3 gap-x-8 text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> 100% Free for College Students
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> In-Browser PDF Preview
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Realtime Focus Timer
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Private Subject Codes
            </span>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-16 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-2">
              Comprehensive Toolkit
            </h2>
            <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Engineered for Higher Academic Performance
            </h3>
            <p className="mt-3 text-sm text-slate-500">
              Stop juggling fragmented WhatsApp groups, drive links, and separate timer apps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, idx) => {
              const Icon = f.icon;
              return (
                <div
                  key={idx}
                  className="group relative p-6 bg-slate-50 hover:bg-white rounded-2xl border border-slate-200/80 hover:border-indigo-200 shadow-xs hover:shadow-xl hover:shadow-indigo-500/5 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-tr ${f.color} flex items-center justify-center text-white mb-5 shadow-md`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                      {f.badge}
                    </span>
                    <h4 className="text-lg font-bold text-slate-900 mt-1 mb-2.5">
                      {f.title}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {f.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Stats */}
      <section className="py-16 bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-white/10">
            {stats.map((st, i) => (
              <div key={i} className="pt-4 md:pt-0">
                <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {st.value}
                </p>
                <p className="mt-2 text-xs sm:text-sm font-medium text-indigo-200">
                  {st.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Workflow Banner */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-xl relative overflow-hidden">
            <div className="max-w-xl">
              <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                Ready in seconds
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-4 leading-snug">
                Join your classmates or start a new group today.
              </h3>
              <p className="text-sm text-slate-600 mt-3 leading-relaxed">
                Experience synced Pomodoro cycles, interactive PDF reading, and instant peer Q&A designed specifically for engineering and college curricula.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/register"
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition-all"
                >
                  Create Free Account
                </Link>
                <Link
                  to="/login"
                  className="px-6 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-all"
                >
                  Quick Demo Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-slate-800">BrainSync</span>
            <span>&bull; Collaborative Academic Platform</span>
          </div>
          <div>
            Built with React 19, Tailwind CSS v4, Express, and Node.js.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;

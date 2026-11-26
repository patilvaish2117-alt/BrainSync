import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, LogIn, AlertCircle, Loader2, Sparkles, Shield, User } from 'lucide-react';
import { formatErrorMessage } from '../utils/errorHelper';
import toast from 'react-hot-toast';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await login(email, password);
      if (res && !res.success) {
        setError(formatErrorMessage(res.error, 'Invalid credentials. Please check your email and password.'));
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = formatErrorMessage(err, 'Invalid credentials. Please verify your email and password.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    try {
      setLoading(true);
      setError(null);
      const res = await login(demoEmail, demoPassword);
      if (res && !res.success) {
        setError(formatErrorMessage(res.error, 'Quick login failed. Please try manual login.'));
        return;
      }
      navigate('/dashboard');
    } catch (err) {
      const msg = formatErrorMessage(err, 'Quick login failed. Please try manual login.');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center sm:text-left">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Enter your academic credentials to access your study groups.
        </p>
      </div>

      {/* Quick Demo Login Preset Buttons */}
      <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100">
        <div className="flex items-center gap-2 mb-2 text-xs font-bold text-indigo-900 uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          Quick Demo Accounts (1-Click Test)
        </div>
        <p className="text-[11px] text-slate-600 mb-3">
          Select any seeded persona to test without typing passwords:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickLogin('aarav@brainsync.edu', 'student123')}
            className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-indigo-200/80 hover:border-indigo-500 hover:shadow-xs text-left transition-all group cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate">Aarav Sharma</p>
              <p className="text-[10px] text-slate-500">CS Student</p>
            </div>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickLogin('vaishnavi@brainsync.edu', 'student123')}
            className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-indigo-200/80 hover:border-indigo-500 hover:shadow-xs text-left transition-all group cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-violet-600 group-hover:text-white transition-colors">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate">Vaishnavi Patil</p>
              <p className="text-[10px] text-slate-500">Peer Contributor</p>
            </div>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleQuickLogin('admin@brainsync.edu', 'admin123')}
            className="sm:col-span-2 flex items-center gap-2 p-2.5 rounded-xl bg-white border border-amber-300 hover:border-amber-500 hover:shadow-xs text-left transition-all group cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-xs shrink-0 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Shield className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800">Dr. Sarah Mitchell</p>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold uppercase">
                  Platform Admin
                </span>
              </div>
              <p className="text-[10px] text-slate-500">Moderation, audit logs & user management</p>
            </div>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            {typeof error === 'object' && error !== null
              ? error.message || error.code || 'Authentication failed'
              : String(error)}
          </span>
        </div>
      )}

      {/* Manual Login Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Institutional Email
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. yourname@brainsync.edu"
              required
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 transition-all"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Password
            </label>
            <span className="text-[11px] text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer">
              Forgot password?
            </span>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-800 transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-xl transition-all shadow-md shadow-indigo-600/20 disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing In...
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4" />
              Sign In to BrainSync
            </>
          )}
        </button>
      </form>

      <div className="pt-2 text-center text-xs text-slate-500">
        Don&apos;t have an account yet?{' '}
        <Link to="/register" className="font-bold text-indigo-600 hover:text-indigo-700">
          Create free student account
        </Link>
      </div>
    </div>
  );
};

export default LoginPage;

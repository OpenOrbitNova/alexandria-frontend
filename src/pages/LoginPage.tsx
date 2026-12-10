import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Library, ArrowRight, ShieldCheck, Database, KeyRound } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login({ login: identifier, password });
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Invalid username/email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans selection:bg-emerald-500/30 selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold">
            <Library className="w-6 h-6" />
          </div>
        </div>
        <h2 className="text-center text-2xl lg:text-3xl font-extrabold tracking-tight text-white">
          Sign in to Alexandria
        </h2>
        <p className="mt-1.5 text-center text-xs text-neutral-400">
          Multi-tenant metadata object storage & cryptographic isolation
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="glass-panel py-8 px-6 rounded-3xl sm:px-10 border border-[#1f2228] shadow-2xl">
          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
              <span>{error}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="developer@alexandria.io"
                className="w-full px-3.5 py-2.5 bg-[#14161d] border border-[#232630] rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-neutral-300">
                  Password
                </label>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 bg-[#14161d] border border-[#232630] rounded-xl text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-emerald-500/60 focus:ring-1 focus:ring-emerald-500/30 transition"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="apple-press w-full mt-2 py-2.5 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black text-xs font-semibold rounded-xl flex items-center justify-center space-x-2 transition shadow-sm"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>

          <div className="mt-6 border-t border-[#1f2228] pt-4 text-center">
            <span className="text-xs text-neutral-400">Don't have an account? </span>
            <Link to="/register" className="apple-press text-xs font-semibold text-emerald-400 hover:text-emerald-300">
              Create an account
            </Link>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-2xl glass-panel border border-[#1f2228]">
            <Database className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
            <span className="text-[10px] text-neutral-400 block font-medium">S3-Compatible</span>
          </div>
          <div className="p-3 rounded-2xl glass-panel border border-[#1f2228]">
            <ShieldCheck className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
            <span className="text-[10px] text-neutral-400 block font-medium">Tenant Isolated</span>
          </div>
          <div className="p-3 rounded-2xl glass-panel border border-[#1f2228]">
            <KeyRound className="w-4 h-4 text-violet-400 mx-auto mb-1" />
            <span className="text-[10px] text-neutral-400 block font-medium">OAuth2 Keys</span>
          </div>
        </div>
      </div>
    </div>
  );
};

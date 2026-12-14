import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronDown, GraduationCap, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { btnPrimary, inputCls } from '../../components/ui';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'superadmin@demoschool.edu', desc: 'Full system & audit logs' },
  { role: 'School Admin', email: 'admin@demoschool.edu', desc: 'Operations, students & CMS' },
  { role: 'Principal', email: 'principal@demoschool.edu', desc: 'Approvals & academics' },
  { role: 'Teacher', email: 'teacher@demoschool.edu', desc: 'Attendance, marks & homework' },
  { role: 'Accountant', email: 'accountant@demoschool.edu', desc: 'Fees, payroll & expenses' },
  { role: 'Receptionist', email: 'receptionist@demoschool.edu', desc: 'Enquiries & admissions' },
  { role: 'Librarian', email: 'librarian@demoschool.edu', desc: 'Catalog & circulation' },
  { role: 'Transport Mgr', email: 'transport@demoschool.edu', desc: 'Fleet, routes & stops' },
  { role: 'Student', email: 'student@demoschool.edu', desc: 'Aarav Patel (Class 10-A)' },
  { role: 'Parent', email: 'parent@demoschool.edu', desc: 'Sanjay Patel (2 children)' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('superadmin@demoschool.edu');
  const [password, setPassword] = useState('Demo@123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDemo, setShowDemo] = useState(true);

  const [mode, setMode] = useState<'login' | 'forgot' | 'reset'>('login');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(identifier, password);
      if (user.role === 'STUDENT') navigate('/erp/student-portal');
      else if (user.role === 'PARENT') navigate('/erp/parent-portal');
      else if (user.role === 'TEACHER') navigate('/erp/teacher-portal');
      else navigate('/erp/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail });
      setInfoMsg(`${res.message}${res.demoResetCode ? ` (Recovery Code: ${res.demoResetCode})` : ''}`);
      setMode('reset');
    } catch (err: any) {
      setError(err.message || 'Failed to request reset');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await api.post('/auth/reset-password', { email: resetEmail, token: resetCode, newPassword });
      setInfoMsg(res.message);
      setMode('login');
    } catch (err: any) {
      setError(err.message || 'Reset failed');
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-white">
      {/* Left Editorial Campus Showcase */}
      <div className="hidden lg:flex lg:col-span-5 relative bg-[#0B1F3A] text-white flex-col justify-between p-10 overflow-hidden">
        <img
          src="/images/campus-hero.jpg"
          alt="Demo School Campus"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#08172c] via-[#0B1F3A]/80 to-[#0B1F3A]/70" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#0B1F3A]">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight">Demo School</span>
            <span className="block text-[11px] text-sky-200/80">CBSE K-12 Institution • Est. 1998</span>
          </div>
        </div>

        <div className="relative z-10 space-y-4 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-300">Unified School ERP</p>
          <h2 className="text-3xl font-bold leading-tight">
            One connected platform for students, parents, faculty & administration.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Real-time attendance, dynamic fee billing, conflict-free timetables, automated report cards, and role-scoped portals.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/15 pt-5">
          <span>Session 2026–2027</span>
          <span>HSR Layout, Bengaluru</span>
        </div>
      </div>

      {/* Right Login Panel */}
      <div className="lg:col-span-7 flex flex-col justify-center px-4 py-8 sm:px-12 lg:px-16 bg-[#F6F8FB]">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden mb-6 flex items-center gap-3 rounded-xl bg-[#0B1F3A] p-4 text-white">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#0B1F3A]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold leading-none">Demo School ERP</p>
              <p className="text-[11px] text-sky-200 mt-1">Session 2026–2027 • Role-Based Portal</p>
            </div>
          </div>

          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] mb-6">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Demo School Website
          </Link>

          <div className="rounded-xl border border-slate-200/90 bg-white p-5 sm:p-8 shadow-xs">
            <h1 className="text-xl font-bold text-[#0B1F3A]">Sign in to your account</h1>
            <p className="text-xs text-slate-500 mt-1 mb-6">Enter your school credentials to access your role workspace.</p>

            {error && <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{error}</div>}
            {infoMsg && <div className="mb-4 rounded-lg bg-sky-50 border border-sky-200 p-3 text-xs text-sky-800">{infoMsg}</div>}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email or Username</label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      required
                      className={`${inputCls} pl-9`}
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">Password</label>
                    <button type="button" onClick={() => setMode('forgot')} className="text-[11px] font-medium text-sky-700 hover:underline cursor-pointer">
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      required
                      className={`${inputCls} pl-9`}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>
                <button type="submit" disabled={loading} className={`${btnPrimary} w-full py-2.5`}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
                <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5 pt-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Protected by role-based access & active session verification
                </p>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <p className="text-xs text-slate-600">Enter your registered school email to generate a 6-digit recovery code.</p>
                <input type="email" required className={inputCls} placeholder="Email address" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} />
                <div className="flex gap-2">
                  <button type="submit" className={btnPrimary}>Send Code</button>
                  <button type="button" onClick={() => setMode('login')} className="text-xs text-slate-500 px-3 cursor-pointer">Cancel</button>
                </div>
              </form>
            )}

            {mode === 'reset' && (
              <form onSubmit={handleReset} className="space-y-4">
                <input required className={inputCls} placeholder="6-digit Recovery Code" value={resetCode} onChange={(e) => setResetCode(e.target.value)} />
                <input type="password" required minLength={6} className={inputCls} placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                <button type="submit" className={btnPrimary}>Reset Password</button>
              </form>
            )}
          </div>

          {/* Clean Compact Role Switcher */}
          <div className="mt-5 rounded-xl border border-slate-200/90 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setShowDemo(!showDemo)}
              className="w-full flex items-center justify-between px-4 py-3 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
            >
              <span>Evaluator Quick-Switch Accounts (Password: Demo@123)</span>
              <ChevronDown className={`h-4 w-4 text-slate-400 transition ${showDemo ? 'rotate-180' : ''}`} />
            </button>
            {showDemo && (
              <div className="border-t border-slate-100 p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.email);
                      setPassword('Demo@123');
                      setMode('login');
                    }}
                    className={`rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                      identifier === acc.email
                        ? 'border-[#0B1F3A] bg-[#0B1F3A]/[0.04]'
                        : 'border-slate-200/70 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-[#0B1F3A]">{acc.role}</p>
                    <p className="text-[10px] text-slate-500 truncate">{acc.desc}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

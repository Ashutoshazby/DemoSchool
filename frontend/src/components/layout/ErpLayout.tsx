import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bus,
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileText,
  GraduationCap,
  Home,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Modal, btnPrimary, inputCls } from '../ui';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  permission?: string;
}

export function ErpLayout() {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickJump, setQuickJump] = useState('');
  const [passModal, setPassModal] = useState(false);
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '' });
  const [passMsg, setPassMsg] = useState('');
  const [passErr, setPassErr] = useState('');

  if (!user) return null;

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Workspace',
      items: [
        { to: '/erp/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
        ...(user.role === 'STUDENT'
          ? [{ to: '/erp/student-portal', label: 'My Student Portal', icon: <GraduationCap className="h-4 w-4" /> }]
          : []),
        ...(user.role === 'PARENT'
          ? [{ to: '/erp/parent-portal', label: 'Parent Portal', icon: <Users className="h-4 w-4" /> }]
          : []),
        ...(user.role === 'TEACHER'
          ? [{ to: '/erp/teacher-portal', label: 'Teacher Workspace', icon: <ClipboardList className="h-4 w-4" /> }]
          : []),
      ],
    },
    {
      title: 'Academics',
      items: [
        { to: '/erp/students', label: 'Students', icon: <Users className="h-4 w-4" />, permission: 'students.view' },
        { to: '/erp/admissions', label: 'Admissions', icon: <UserPlus className="h-4 w-4" />, permission: 'admissions.view' },
        { to: '/erp/attendance', label: 'Attendance', icon: <CalendarCheck className="h-4 w-4" />, permission: 'attendance.view' },
        { to: '/erp/academics', label: 'Classes & Timetable', icon: <BookOpen className="h-4 w-4" />, permission: 'academics.view' },
        { to: '/erp/exams', label: 'Exams & Results', icon: <Award className="h-4 w-4" />, permission: 'exams.view' },
        { to: '/erp/homework', label: 'Homework', icon: <FileText className="h-4 w-4" />, permission: 'homework.view' },
      ],
    },
    {
      title: 'Finance & HR',
      items: [
        { to: '/erp/fees', label: 'Fees & Accounts', icon: <CreditCard className="h-4 w-4" />, permission: 'fees.view' },
        { to: '/erp/hr', label: 'Faculty & Staff', icon: <UserCheck className="h-4 w-4" />, permission: 'hr.view' },
        { to: '/erp/payroll', label: 'Salary & Payroll', icon: <Wallet className="h-4 w-4" />, permission: 'payroll.view' },
        { to: '/erp/expenses', label: 'Expenses & Stock', icon: <Package className="h-4 w-4" />, permission: 'expenses.view' },
      ],
    },
    {
      title: 'Administration',
      items: [
        { to: '/erp/notices', label: 'Notice Board', icon: <Bell className="h-4 w-4" />, permission: 'notices.view' },
        { to: '/erp/library', label: 'Library', icon: <BookOpen className="h-4 w-4" />, permission: 'library.view' },
        { to: '/erp/transport', label: 'Transport', icon: <Bus className="h-4 w-4" />, permission: 'transport.view' },
        { to: '/erp/reports', label: 'Reports', icon: <BarChart3 className="h-4 w-4" />, permission: 'reports.view' },
        { to: '/erp/settings', label: 'Settings & CMS', icon: <Settings className="h-4 w-4" />, permission: 'settings.view' },
      ],
    },
  ];

  const permittedItems = navGroups
    .flatMap((g) => g.items)
    .filter((i) => !i.permission || hasPermission(i.permission));

  const currentPageLabel =
    permittedItems.find((i) => location.pathname.startsWith(i.to))?.label || 'ERP Console';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassErr('');
    setPassMsg('');
    try {
      const res = await api.post('/auth/change-password', passForm);
      setPassMsg(res.message);
      setPassForm({ currentPassword: '', newPassword: '' });
    } catch (err: any) {
      setPassErr(err.message || 'Failed to update password');
    }
  };

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    const match = permittedItems.find((i) =>
      i.label.toLowerCase().includes(quickJump.trim().toLowerCase())
    );
    if (match) {
      navigate(match.to);
      setQuickJump('');
    }
  };

  const renderSidebar = () => (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-slate-300 border-r border-slate-800">
      <div className="flex h-15 items-center justify-between border-b border-white/10 px-4">
        <Link to="/erp/dashboard" className="flex items-center gap-2.5 text-white">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#0B1F3A] font-bold">
            <GraduationCap className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-tight leading-none">Demo School</span>
            <span className="block text-[10px] text-slate-400 mt-0.5">Academic ERP • 2026–27</span>
          </div>
        </Link>
        <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter((item) => !item.permission || hasPermission(item.permission));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) =>
                      `group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition ${
                        isActive
                          ? 'bg-white/12 text-white border-l-2 border-sky-400 rounded-l-none'
                          : 'text-slate-300/90 hover:bg-white/[0.06] hover:text-white'
                      }`
                    }
                  >
                    <span className="text-slate-400 group-hover:text-sky-300 transition">{item.icon}</span>
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-white/10 p-3 space-y-1">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
        >
          <Home className="h-3.5 w-3.5 text-slate-400" /> Public School Website
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/15 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB]">
      <aside className="hidden lg:block w-60 shrink-0 no-print sticky top-0 h-screen">{renderSidebar()}</aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="w-60 h-full">{renderSidebar()}</div>
          <div className="flex-1 bg-slate-950/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-15 bg-white/95 backdrop-blur-xs border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline font-medium text-slate-400">Demo School</span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-slate-300" />
              <span className="font-semibold text-[#0B1F3A] truncate">{currentPageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <form onSubmit={handleQuickJump} className="hidden md:block relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                list="erp-modules-list"
                value={quickJump}
                onChange={(e) => setQuickJump(e.target.value)}
                placeholder="Jump to module..."
                className="w-48 rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:bg-white focus:border-[#0B1F3A] focus:outline-none"
              />
              <datalist id="erp-modules-list">
                {permittedItems.map((i) => (
                  <option key={i.to} value={i.label} />
                ))}
              </datalist>
            </form>

            <span className="hidden sm:inline-flex items-center rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A]">
              {user.roleDisplayName}
            </span>

            <button
              onClick={() => setPassModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              title="Security & Password"
            >
              <KeyRound className="h-3.5 w-3.5" />
            </button>

            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B1F3A] text-[11px] font-bold text-white">
                {user.fullName
                  .split(' ')
                  .map((p) => p[0])
                  .slice(0, 2)
                  .join('')}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-none">{user.fullName}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">{user.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <Modal open={passModal} onClose={() => setPassModal(false)} title="Account Security & Password">
        <form onSubmit={handlePasswordChange} className="space-y-4">
          {passErr && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{passErr}</div>}
          {passMsg && <div className="rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{passMsg}</div>}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              className={inputCls}
              value={passForm.currentPassword}
              onChange={(e) => setPassForm({ ...passForm, currentPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              className={inputCls}
              value={passForm.newPassword}
              onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
            />
          </div>
          <button type="submit" className={btnPrimary}>
            Update Password
          </button>
        </form>
      </Modal>
    </div>
  );
}

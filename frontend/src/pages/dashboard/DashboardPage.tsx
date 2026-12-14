import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CreditCard,
  DollarSign,
  GraduationCap,
  TrendingDown,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, PageHeader, StatCard, btnPrimary, btnSecondary } from '../../components/ui';

const PIE_COLORS = ['#0B1F3A', '#0284C7', '#0EA5E9', '#10B981', '#F59E0B', '#64748B'];

export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading dashboard analytics..." />;
  if (!data) return <div className="p-8 text-slate-500">Failed to load dashboard.</div>;

  const { kpis, charts, upcomingEvents, recentActivities, pendingApprovals, notifications } = data;

  const secondaryMetrics = [
    { label: 'Teachers', value: kpis.totalTeachers, to: '/erp/hr' },
    { label: 'Support Staff', value: kpis.totalStaff, to: '/erp/hr' },
    { label: 'Classes', value: kpis.totalClasses, to: '/erp/academics' },
    { label: 'Collected Today', value: formatCurrency(kpis.feeCollectionToday), to: '/erp/fees' },
    { label: 'Total Expenses', value: formatCurrency(kpis.totalExpenses), to: '/erp/expenses' },
    { label: 'Upcoming Events', value: kpis.upcomingEventsCount, to: '/erp/academics' },
    { label: 'Open Enquiries', value: kpis.newAdmissionEnquiries, to: '/erp/admissions' },
    { label: 'Staff on Leave', value: kpis.staffOnLeave, to: '/erp/hr' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Overview — ${user?.roleDisplayName}`}
        subtitle={`Signed in as ${user?.fullName} • Academic Session 2026–2027`}
        actions={
          <div className="flex flex-wrap gap-2">
            {hasPermission('students.create') && (
              <Link to="/erp/students" className={btnPrimary}>
                <UserPlus className="h-4 w-4" /> Enroll Student
              </Link>
            )}
            {hasPermission('fees.create') && (
              <Link to="/erp/fees" className={btnSecondary}>
                <CreditCard className="h-4 w-4" /> Collect Fee
              </Link>
            )}
            {hasPermission('attendance.create') && (
              <Link to="/erp/attendance" className={btnSecondary}>
                Mark Attendance
              </Link>
            )}
          </div>
        }
      />

      {/* Primary Executive KPIs (4 clean hero metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Students"
          value={kpis.totalStudents}
          subtext="Across Nursery to Class 12"
          icon={<GraduationCap className="h-4.5 w-4.5" />}
          tone="navy"
        />
        <StatCard
          label="Today's Attendance"
          value={`${kpis.todayAttendancePercent}%`}
          subtext={`${kpis.todayAttendanceCount} students marked`}
          icon={<UserCheck className="h-4.5 w-4.5" />}
          tone="emerald"
        />
        <StatCard
          label="Monthly Fee Collection"
          value={formatCurrency(kpis.monthlyFeeCollection)}
          subtext={`Today: ${formatCurrency(kpis.feeCollectionToday)}`}
          icon={<DollarSign className="h-4.5 w-4.5" />}
          tone="sky"
        />
        <StatCard
          label="Pending Fee Balance"
          value={formatCurrency(kpis.pendingFees)}
          subtext="Unpaid & overdue invoices"
          icon={<TrendingDown className="h-4.5 w-4.5" />}
          tone="amber"
        />
      </div>

      {/* Compact Secondary Operational Strip (replaces monotonous 12-card grid) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 rounded-xl border border-slate-200/90 bg-white">
        {secondaryMetrics.map((m) => (
          <Link
            key={m.label}
            to={m.to}
            className="px-4 py-3 hover:bg-slate-50/80 transition first:rounded-l-xl last:rounded-r-xl"
          >
            <p className="text-[11px] font-medium text-slate-500">{m.label}</p>
            <p className="mt-1 text-base font-bold text-[#0B1F3A] tabular-nums">{m.value}</p>
          </Link>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card
          title="Fee Collection vs Operational Expenses"
          subtitle="6-month financial performance (INR)"
          className="lg:col-span-7"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.financialTrend} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => formatCurrency(Number(val))}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="feeCollection" name="Fee Collection" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Daily Student Attendance Trend"
          subtitle="Presence rate across recent school days"
          className="lg:col-span-5"
        >
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.attendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="rate"
                  name="Attendance %"
                  stroke="#0284C7"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#0B1F3A' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card title="Class-Wise Enrollment Distribution" subtitle="Student strength by grade" className="lg:col-span-7">
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.classDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-25} textAnchor="end" height={50} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Bar dataKey="students" name="Students" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Admissions Pipeline" subtitle="Applications by workflow stage" className="lg:col-span-5">
          <div className="h-68">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.admissionStats} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={48} outerRadius={82} paddingAngle={3}>
                  {charts.admissionStats.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Action Required" subtitle="Pending reviews and alerts">
          <div className="divide-y divide-slate-100 text-xs">
            {[
              { label: 'Leave Applications', count: pendingApprovals.leaveRequests, to: '/erp/hr', tone: 'text-amber-700 bg-amber-50' },
              { label: 'Expense Approvals', count: pendingApprovals.expenseApprovals, to: '/erp/expenses', tone: 'text-sky-700 bg-sky-50' },
              { label: 'Admission Reviews', count: pendingApprovals.admissionReviews, to: '/erp/admissions', tone: 'text-emerald-700 bg-emerald-50' },
              { label: 'Low Stock Inventory', count: pendingApprovals.lowStockAlerts, to: '/erp/expenses', tone: 'text-rose-700 bg-rose-50' },
            ].map((item) => (
              <Link key={item.label} to={item.to} className="flex items-center justify-between py-2.5 hover:bg-slate-50 px-1 rounded transition">
                <span className="font-medium text-slate-700">{item.label}</span>
                <div className="flex items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 font-bold tabular-nums ${item.tone}`}>{item.count}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Academic Calendar" subtitle="Upcoming campus events">
          <div className="space-y-3">
            {upcomingEvents.length === 0 ? (
              <p className="text-xs text-slate-500">No upcoming events scheduled.</p>
            ) : (
              upcomingEvents.map((ev: any) => (
                <div key={ev.id} className="flex items-start gap-3 border-b border-slate-100 pb-2.5 last:border-none">
                  <div className="rounded-md bg-slate-100 p-1.5 text-[#0B1F3A]">
                    <Calendar className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#0B1F3A]">{ev.title}</p>
                    <p className="text-[11px] text-slate-500">{formatDate(ev.date)} • {ev.type}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card title="Notifications & Audit Feed" subtitle="Latest system updates">
          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {notifications.map((n: any) => (
              <div key={n.id} className="rounded-lg bg-sky-50/70 border border-sky-100 px-3 py-2">
                <p className="text-xs font-semibold text-[#0B1F3A] flex items-center gap-1.5">
                  <Bell className="h-3 w-3 text-sky-600" /> {n.title}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">{n.message}</p>
              </div>
            ))}
            {recentActivities.slice(0, 4).map((a: any) => (
              <div key={a.id} className="text-xs text-slate-600 border-b border-slate-100 pb-2 last:border-none">
                <p className="font-medium text-slate-800">{a.details || `${a.action} in ${a.module}`}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{a.user?.fullName || 'System'} • {formatDate(a.createdAt)}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

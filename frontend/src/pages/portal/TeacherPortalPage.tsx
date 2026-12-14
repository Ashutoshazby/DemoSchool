import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, ClipboardList, FileText, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatCard, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function TeacherPortalPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'CASUAL', fromDate: '', toDate: '', reason: '' });

  const load = () => {
    setLoading(true);
    api.get('/portal/teacher').then(setData).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/hr/leaves', { applicantType: 'TEACHER', teacherId: data.teacher?.id, ...leaveForm });
    setLeaveModal(false);
    load();
  };

  if (loading || !data) return <LoadingSpinner />;
  const { teacher, classSections, subjectMappings, timetable, assignments, leaves, notices } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Teacher Workspace — ${teacher?.firstName} ${teacher?.lastName}`}
        subtitle={`${teacher?.employeeId} • ${teacher?.department} • ${teacher?.designation}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to="/erp/attendance" className={btnSecondary}><CalendarCheck className="h-4 w-4" /> Mark Attendance</Link>
            <Link to="/erp/exams" className={btnSecondary}><ClipboardList className="h-4 w-4" /> Enter Marks</Link>
            <button onClick={() => setLeaveModal(true)} className={btnPrimary}><Plus className="h-4 w-4" /> Apply Leave</button>
          </div>
        }
      />

      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard label="Assigned Class Teacher" value={classSections.length} subtext="Sections managed" icon={<BookOpen className="h-5 w-5" />} tone="navy" />
        <StatCard label="Assigned Subjects" value={subjectMappings.length} subtext="Subject allocations" icon={<ClipboardList className="h-5 w-5" />} tone="sky" />
        <StatCard label="Active Homework" value={assignments.length} subtext="Created assignments" icon={<FileText className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Weekly Periods" value={timetable.length} subtext="Scheduled slots" icon={<CalendarCheck className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="My Weekly Teaching Schedule">
          <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
            {timetable.map((t: any) => (
              <div key={t.id} className="flex justify-between items-center rounded-lg border border-slate-100 px-3 py-2">
                <div>
                  <p className="font-semibold text-[#0f294a]">{t.schoolClass?.name} - {t.section?.name} • {t.subject?.name}</p>
                  <p className="text-slate-500">Day {t.dayOfWeek} • Period {t.periodNo} ({t.startTime}-{t.endTime})</p>
                </div>
                <span className="rounded bg-sky-50 px-2 py-0.5 text-sky-700 font-medium">{t.classroom}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="My Leave Applications & Faculty Notices">
          <div className="space-y-3 text-xs">
            {leaves.map((l: any) => (
              <div key={l.id} className="flex justify-between items-center rounded-lg border border-slate-100 p-2.5">
                <div>
                  <p className="font-semibold">{l.leaveType} ({formatDate(l.fromDate)} - {formatDate(l.toDate)})</p>
                  <p className="text-slate-500">{l.reason}</p>
                </div>
                <StatusBadge status={l.status} />
              </div>
            ))}
            <p className="font-semibold text-slate-700 pt-2">Notices</p>
            {notices.slice(0, 3).map((n: any) => (
              <div key={n.id} className="rounded-lg bg-slate-50 p-2.5">
                <p className="font-semibold text-[#0f294a]">{n.title}</p>
                <p className="text-slate-500">{n.content}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={leaveModal} onClose={() => setLeaveModal(false)} title="Apply for Teacher Leave">
        <form onSubmit={handleLeave} className="space-y-3">
          <select className={inputCls} value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
            <option value="CASUAL">Casual Leave</option>
            <option value="SICK">Sick Leave</option>
            <option value="EARNED">Earned Leave</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" required className={inputCls} value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} />
            <input type="date" required className={inputCls} value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} />
          </div>
          <textarea rows={3} required className={inputCls} placeholder="Reason..." value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
          <button type="submit" className={btnPrimary}>Submit Application</button>
        </form>
      </Modal>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function HrPage() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<'TEACHERS' | 'STAFF' | 'LEAVES'>('TEACHERS');
  const [teachers, setTeachers] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'TEACHER' | 'STAFF' | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', department: 'Mathematics', designation: 'TGT', qualification: 'M.Sc., B.Ed.' });

  const load = async () => {
    setLoading(true);
    try {
      const [empRes, lvRes] = await Promise.all([api.get('/hr/employees'), api.get('/hr/leaves')]);
      setTeachers(empRes.teachers || []);
      setStaff(empRes.staff || []);
      setLeaves(lvRes.leaves || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modal === 'TEACHER') await api.post('/hr/teachers', form);
    else await api.post('/hr/staff', form);
    setModal(null);
    load();
  };

  const handleLeaveReview = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await api.patch(`/hr/leaves/${id}/review`, { status });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty & Staff HR Management"
        subtitle={`${teachers.length} Teachers • ${staff.length} Non-Teaching Staff • Leave Approval Workflow`}
        actions={
          hasPermission('hr.create') && (
            <div className="flex gap-2">
              <button onClick={() => setModal('STAFF')} className={btnSecondary}>
                <Plus className="h-4 w-4" /> Register Staff
              </button>
              <button onClick={() => setModal('TEACHER')} className={btnPrimary}>
                <Plus className="h-4 w-4" /> Register Teacher
              </button>
            </div>
          )
        }
      />

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'TEACHERS', label: `Teachers (${teachers.length})` },
          { key: 'STAFF', label: `Non-Teaching Staff (${staff.length})` },
          { key: 'LEAVES', label: `Leave Requests (${leaves.filter((l) => l.status === 'PENDING').length} Pending)` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === t.key ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'LEAVES' ? (
        <Card title="Leave Applications & Approval Queue">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Applicant</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaves.map((l) => {
                  const person = l.teacher || l.staff || l.student;
                  return (
                    <tr key={l.id}>
                      <td className="p-3">
                        <p className="font-semibold">{person ? `${person.firstName} ${person.lastName}` : '—'}</p>
                        <p className="text-slate-400">{l.applicantType}</p>
                      </td>
                      <td className="p-3">{l.leaveType}</td>
                      <td className="p-3">{formatDate(l.fromDate)} to {formatDate(l.toDate)} ({l.daysCount}d)</td>
                      <td className="p-3 max-w-xs">{l.reason}</td>
                      <td className="p-3"><StatusBadge status={l.status} /></td>
                      <td className="p-3 text-right space-x-1.5">
                        {l.status === 'PENDING' && hasPermission('hr.approve') && (
                          <>
                            <button onClick={() => handleLeaveReview(l.id, 'APPROVED')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-white cursor-pointer">
                              <Check className="h-3 w-3" /> Approve
                            </button>
                            <button onClick={() => handleLeaveReview(l.id, 'REJECTED')} className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-1 text-white cursor-pointer">
                              <X className="h-3 w-3" /> Reject
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Name & Contact</th>
                  <th className="p-3">Department & Role</th>
                  <th className="p-3">Qualification & Exp</th>
                  <th className="p-3">Joined</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(tab === 'TEACHERS' ? teachers : staff).map((e) => (
                  <tr key={e.id}>
                    <td className="p-3 font-mono font-semibold text-[#0f294a]">{e.employeeId}</td>
                    <td className="p-3">
                      <p className="font-semibold text-slate-900">{e.firstName} {e.lastName}</p>
                      <p className="text-slate-500">{e.email} • {e.phone}</p>
                    </td>
                    <td className="p-3">{e.department} • <span className="text-slate-500">{e.designation}</span></td>
                    <td className="p-3">{e.qualification || '—'} ({e.experienceYears} yrs)</td>
                    <td className="p-3">{formatDate(e.joiningDate)}</td>
                    <td className="p-3"><StatusBadge status={e.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={!!modal} onClose={() => setModal(null)} title={`Register New ${modal === 'TEACHER' ? 'Teacher' : 'Staff Member'}`}>
        <form onSubmit={handleRegister} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required className={inputCls} placeholder="First Name" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <input required className={inputCls} placeholder="Last Name" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            <input type="email" required className={inputCls} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input required className={inputCls} placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input required className={inputCls} placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            <input required className={inputCls} placeholder="Designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
          </div>
          <input className={inputCls} placeholder="Qualification" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} />
          <button type="submit" className={btnPrimary}>Save Employee</button>
        </form>
      </Modal>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Award, CalendarCheck, CreditCard, MessageSquare, Send, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatCard, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function ParentPortalPage() {
  const [data, setData] = useState<any>(null);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [loading, setLoading] = useState(true);

  const [leaveModal, setLeaveModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ leaveType: 'SICK', fromDate: '', toDate: '', reason: '' });

  const [msgModal, setMsgModal] = useState(false);
  const [msgForm, setMsgForm] = useState({ teacherId: '', subject: '', message: '' });

  const load = async (childId = selectedChildId) => {
    setLoading(true);
    try {
      const res = await api.get(`/portal/parent${childId ? `?childId=${childId}` : ''}`);
      setData(res);
      setSelectedChildId(res.selectedChildId);
      if (res.teachers?.length && !msgForm.teacherId) {
        setMsgForm((p) => ({ ...p, teacherId: res.teachers[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/hr/leaves', {
      applicantType: 'STUDENT',
      studentId: selectedChildId,
      ...leaveForm,
    });
    setLeaveModal(false);
    load(selectedChildId);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/portal/parent/message', msgForm);
    setMsgModal(false);
    setMsgForm((p) => ({ ...p, subject: '', message: '' }));
    load(selectedChildId);
  };

  if (loading || !data) return <LoadingSpinner />;
  const child = data.childBundle;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Parent Portal — ${data.parent?.fullName}`}
        subtitle="Switch between linked children, review attendance, pay/track fees, apply for leave & message teachers"
        actions={
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setLeaveModal(true)} className={btnSecondary}>Apply Child Leave</button>
            <button onClick={() => setMsgModal(true)} className={btnPrimary}>
              <MessageSquare className="h-4 w-4" /> Message Teacher
            </button>
          </div>
        }
      />

      {/* Multi-child switcher */}
      <div className="flex flex-wrap gap-3">
        {(data.children || []).map((c: any) => (
          <button
            key={c.id}
            onClick={() => load(c.id)}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition cursor-pointer ${
              selectedChildId === c.id
                ? 'border-[#0f294a] bg-[#0f294a] text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Users className="h-5 w-5" />
            <div>
              <p className="text-sm font-bold">{c.firstName} {c.lastName}</p>
              <p className={`text-xs ${selectedChildId === c.id ? 'text-sky-200' : 'text-slate-500'}`}>
                {c.schoolClass?.name} • Sec {c.section?.name} ({c.admissionNumber})
              </p>
            </div>
          </button>
        ))}
      </div>

      {child && (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            <StatCard label="Child Attendance" value={`${child.attendancePercentage}%`} subtext="Recent school days" icon={<CalendarCheck className="h-5 w-5" />} tone="emerald" />
            <StatCard label="Pending Fees" value={formatCurrency(child.pendingFeeTotal)} subtext="Active balance" icon={<CreditCard className="h-5 w-5" />} tone="amber" />
            <StatCard label="Latest Result" value={child.reportCards?.[0] ? `${child.reportCards[0].percentage}%` : 'N/A'} subtext={child.reportCards?.[0]?.exam?.name || 'No exams yet'} icon={<Award className="h-5 w-5" />} tone="sky" />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card title="Fee Invoices & Payment History">
              <div className="space-y-2.5 text-xs">
                {child.invoices.slice(0, 5).map((inv: any) => (
                  <div key={inv.id} className="flex justify-between items-center rounded-lg border border-slate-100 p-3">
                    <div>
                      <p className="font-semibold text-[#0f294a]">{inv.billingPeriod} ({inv.invoiceNumber})</p>
                      <p className="text-slate-500">Due {formatDate(inv.dueDate)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatCurrency(inv.totalAmount)}</p>
                      <StatusBadge status={inv.status} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Teacher Communication & Emergency Contact">
              <div className="mb-3 rounded-lg bg-sky-50 border border-sky-100 p-3 text-xs">
                <p className="font-semibold text-[#0f294a]">Emergency Contact on Record</p>
                <p className="text-slate-600">{child.student.emergencyName} ({child.student.emergencyRel}) • {child.student.emergencyPhone}</p>
              </div>
              <div className="space-y-2.5 text-xs max-h-60 overflow-y-auto">
                {(data.parent?.messages || []).map((m: any) => (
                  <div key={m.id} className={`rounded-lg p-3 ${m.sender === 'PARENT' ? 'bg-slate-50 border border-slate-200' : 'bg-sky-50 border border-sky-100'}`}>
                    <div className="flex justify-between font-semibold text-[#0f294a]">
                      <span>{m.sender === 'PARENT' ? 'You' : `${m.teacher?.firstName} ${m.teacher?.lastName}`}: {m.subject}</span>
                      <span className="text-[10px] text-slate-400">{formatDate(m.createdAt)}</span>
                    </div>
                    <p className="text-slate-600 mt-1">{m.message}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      <Modal open={leaveModal} onClose={() => setLeaveModal(false)} title="Submit Child Leave Application">
        <form onSubmit={handleLeaveSubmit} className="space-y-3">
          <select className={inputCls} value={leaveForm.leaveType} onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}>
            <option value="SICK">Medical / Sick Leave</option>
            <option value="CASUAL">Family / Casual Leave</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" required className={inputCls} value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} />
            <input type="date" required className={inputCls} value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} />
          </div>
          <textarea rows={3} required className={inputCls} placeholder="Reason for leave..." value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} />
          <button type="submit" className={btnPrimary}>Submit Leave Request</button>
        </form>
      </Modal>

      <Modal open={msgModal} onClose={() => setMsgModal(false)} title="Send Message to Teacher">
        <form onSubmit={handleSendMessage} className="space-y-3">
          <select className={inputCls} value={msgForm.teacherId} onChange={(e) => setMsgForm({ ...msgForm, teacherId: e.target.value })}>
            {(data.teachers || []).map((t: any) => <option key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.department})</option>)}
          </select>
          <input required className={inputCls} placeholder="Subject" value={msgForm.subject} onChange={(e) => setMsgForm({ ...msgForm, subject: e.target.value })} />
          <textarea rows={3} required className={inputCls} placeholder="Message..." value={msgForm.message} onChange={(e) => setMsgForm({ ...msgForm, message: e.target.value })} />
          <button type="submit" className={btnPrimary}><Send className="h-4 w-4" /> Send Message</button>
        </form>
      </Modal>
    </div>
  );
}

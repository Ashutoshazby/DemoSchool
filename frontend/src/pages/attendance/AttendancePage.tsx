import React, { useEffect, useState } from 'react';
import { Calendar, Check, CheckCircle2, Edit3, Save } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function AttendancePage() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<'STUDENT' | 'TEACHER' | 'STAFF' | 'REPORT'>('STUDENT');
  const [classes, setClasses] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [sheet, setSheet] = useState<any[]>([]);
  const [notifyParents, setNotifyParents] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  // Report state
  const [report, setReport] = useState<any[]>([]);
  const [repMonth, setRepMonth] = useState(new Date().getMonth() + 1);
  const [repYear, setRepYear] = useState(new Date().getFullYear());

  // Correction Modal
  const [correctModal, setCorrectModal] = useState<any>(null);
  const [correctForm, setCorrectForm] = useState({ status: 'PRESENT', correctionReason: '' });

  useEffect(() => {
    api.get('/academics/overview').then((res) => {
      const cls = res.classes || [];
      setClasses(cls);
      if (cls.length > 0) {
        setClassId(cls[0].id);
        setSectionId(cls[0].sections?.[0]?.id || '');
      }
    });
  }, []);

  const loadSheet = async () => {
    if (tab === 'REPORT') {
      setLoading(true);
      try {
        const res = await api.get(`/attendance/monthly-report?month=${repMonth}&year=${repYear}${classId ? `&classId=${classId}` : ''}`);
        setReport(res.report || []);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (tab === 'STUDENT' && (!classId || !sectionId)) return;
    setLoading(true);
    try {
      const q = new URLSearchParams({ targetType: tab, date });
      if (tab === 'STUDENT') {
        q.set('classId', classId);
        q.set('sectionId', sectionId);
      }
      const res = await api.get(`/attendance?${q.toString()}`);
      setSheet(res.sheet || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSheet();
  }, [tab, classId, sectionId, date, repMonth, repYear]);

  const updateRowStatus = (idx: number, status: string) => {
    setSheet((prev) => prev.map((r, i) => (i === idx ? { ...r, status } : r)));
  };

  const markAllPresent = () => {
    setSheet((prev) => prev.map((r) => ({ ...r, status: 'PRESENT' })));
  };

  const handleSaveBulk = async () => {
    setSaving(true);
    setMsg('');
    try {
      const entries = sheet.map((r) => ({
        targetId: r.studentId || r.teacherId || r.staffId,
        status: r.status,
        remarks: r.remarks,
      }));
      await api.post('/attendance/bulk', {
        targetType: tab,
        date,
        classId: tab === 'STUDENT' ? classId : undefined,
        sectionId: tab === 'STUDENT' ? sectionId : undefined,
        entries,
        notifyParents: tab === 'STUDENT' && notifyParents,
      });
      setMsg('Attendance saved successfully!');
      loadSheet();
    } finally {
      setSaving(false);
    }
  };

  const handleCorrectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.patch(`/attendance/${correctModal.attendanceId}/correct`, correctForm);
    setCorrectModal(null);
    loadSheet();
  };

  const sections = classes.find((c) => c.id === classId)?.sections || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        subtitle="Daily student, teacher & staff attendance, authorized corrections & monthly % reports"
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'STUDENT', label: 'Student Attendance' },
          { key: 'TEACHER', label: 'Teacher Attendance' },
          { key: 'STAFF', label: 'Staff Attendance' },
          { key: 'REPORT', label: 'Monthly Reports & %' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition cursor-pointer ${
              tab === t.key ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {msg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      {/* Controls */}
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          {tab !== 'REPORT' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Attendance Date</label>
              <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          )}

          {(tab === 'STUDENT' || tab === 'REPORT') && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Class</label>
              <select
                className={inputCls}
                value={classId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setClassId(cid);
                  const secs = classes.find((c) => c.id === cid)?.sections || [];
                  setSectionId(secs[0]?.id || '');
                }}
              >
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}

          {tab === 'STUDENT' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Section</label>
              <select className={inputCls} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                {sections.map((s: any) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
              </select>
            </div>
          )}

          {tab === 'REPORT' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Month</label>
                <select className={inputCls} value={repMonth} onChange={(e) => setRepMonth(Number(e.target.value))}>
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(2026, i, 1).toLocaleString('en-US', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Year</label>
                <input type="number" className={inputCls} value={repYear} onChange={(e) => setRepYear(Number(e.target.value))} />
              </div>
            </>
          )}

          {tab !== 'REPORT' && hasPermission('attendance.create') && (
            <div className="ml-auto flex flex-wrap items-center gap-3">
              {tab === 'STUDENT' && (
                <label className="flex items-center gap-1.5 text-xs text-slate-600">
                  <input type="checkbox" checked={notifyParents} onChange={(e) => setNotifyParents(e.target.checked)} />
                  Notify parents on Absent
                </label>
              )}
              <button onClick={markAllPresent} className={btnSecondary}>
                <Check className="h-4 w-4" /> Mark All Present
              </button>
              <button onClick={handleSaveBulk} disabled={saving} className={btnPrimary}>
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Attendance'}
              </button>
            </div>
          )}
        </div>
      </Card>

      {/* Sheet or Report Table */}
      <Card>
        {loading ? (
          <LoadingSpinner />
        ) : tab === 'REPORT' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">Admission No</th>
                  <th className="p-3">Student</th>
                  <th className="p-3">Class</th>
                  <th className="p-3">Present</th>
                  <th className="p-3">Late</th>
                  <th className="p-3">Absent</th>
                  <th className="p-3">Leave</th>
                  <th className="p-3">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.map((r) => (
                  <tr key={r.studentId}>
                    <td className="p-3 font-mono text-xs">{r.admissionNumber}</td>
                    <td className="p-3 font-medium">{r.name}</td>
                    <td className="p-3 text-xs text-slate-600">{r.className}</td>
                    <td className="p-3 text-emerald-700 font-semibold">{r.present}</td>
                    <td className="p-3 text-amber-600">{r.late}</td>
                    <td className="p-3 text-rose-600 font-semibold">{r.absent}</td>
                    <td className="p-3 text-sky-600">{r.leave}</td>
                    <td className="p-3">
                      <span className={`font-bold ${r.percentage >= 75 ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {r.percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3">ID / Roll</th>
                  <th className="p-3">Name</th>
                  <th className="p-3">Status Selection</th>
                  <th className="p-3">Current Status</th>
                  <th className="p-3 text-right">Correction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sheet.map((row, idx) => (
                  <tr key={row.studentId || row.teacherId || row.staffId} className="hover:bg-slate-50/70">
                    <td className="p-3 font-mono text-xs text-slate-600">
                      {row.admissionNumber || row.employeeId} {row.rollNumber ? `(Roll ${row.rollNumber})` : ''}
                    </td>
                    <td className="p-3 font-medium text-slate-900">
                      {row.name}
                      {row.department && <span className="ml-2 text-xs text-slate-500">({row.department})</span>}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {(['PRESENT', 'ABSENT', 'LATE', 'LEAVE'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => updateRowStatus(idx, st)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                              row.status === st
                                ? st === 'PRESENT'
                                  ? 'bg-emerald-600 text-white'
                                  : st === 'ABSENT'
                                  ? 'bg-rose-600 text-white'
                                  : st === 'LATE'
                                  ? 'bg-amber-500 text-white'
                                  : 'bg-sky-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <StatusBadge status={row.status} />
                      {row.isCorrected && <span className="ml-1.5 text-[10px] text-amber-700 font-semibold">(Corrected)</span>}
                    </td>
                    <td className="p-3 text-right">
                      {row.attendanceId && hasPermission('attendance.approve') && (
                        <button
                          onClick={() => {
                            setCorrectModal(row);
                            setCorrectForm({ status: row.status, correctionReason: '' });
                          }}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" /> Correct
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!correctModal} onClose={() => setCorrectModal(null)} title="Authorized Attendance Correction">
        <form onSubmit={handleCorrectSubmit} className="space-y-4">
          <p className="text-xs text-slate-600">Correcting record for <strong>{correctModal?.name}</strong></p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Corrected Status</label>
            <select className={inputCls} value={correctForm.status} onChange={(e) => setCorrectForm({ ...correctForm, status: e.target.value })}>
              <option value="PRESENT">PRESENT</option>
              <option value="ABSENT">ABSENT</option>
              <option value="LATE">LATE</option>
              <option value="LEAVE">LEAVE</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Authorization Reason *</label>
            <input required className={inputCls} value={correctForm.correctionReason} onChange={(e) => setCorrectForm({ ...correctForm, correctionReason: e.target.value })} placeholder="e.g. Medical note verified by Principal" />
          </div>
          <button type="submit" className={btnPrimary}>Save Correction</button>
        </form>
      </Modal>
    </div>
  );
}

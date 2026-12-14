import React, { useEffect, useState } from 'react';
import { CheckCircle2, UserCheck, UserPlus } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function AdmissionsManagePage() {
  const { hasPermission } = useAuth();
  const [admissions, setAdmissions] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [convertModal, setConvertModal] = useState<any>(null);
  const [target, setTarget] = useState({ classId: '', sectionId: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [adm, acad] = await Promise.all([api.get('/admissions'), api.get('/academics/overview')]);
      setAdmissions(adm.admissions || []);
      setClasses(acad.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: string, documentsVerified?: boolean) => {
    await api.patch(`/admissions/${id}/status`, { status, documentsVerified });
    load();
  };

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post(`/admissions/${convertModal.id}/convert`, target);
    setConvertModal(null);
    setMsg(`Enrolled ${res.student.firstName} ${res.student.lastName} as ${res.student.admissionNumber}!`);
    load();
  };

  const activeSections = classes.find((c) => c.id === target.classId)?.sections || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admission Management"
        subtitle="Review online enquiries, verify documents, approve applications & convert to student records"
      />

      {msg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <Card>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">App #</th>
                  <th className="p-3">Applicant & Class</th>
                  <th className="p-3">Parent Contact</th>
                  <th className="p-3">Prev School / Marks</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admissions.map((a) => (
                  <tr key={a.id}>
                    <td className="p-3 font-mono font-semibold text-[#0f294a]">{a.applicationNo}</td>
                    <td className="p-3">
                      <p className="font-semibold">{a.applicantName} ({a.gender})</p>
                      <p className="text-slate-500">{a.applyingForClass} • Applied {formatDate(a.createdAt)}</p>
                    </td>
                    <td className="p-3">
                      <p>{a.parentName}</p>
                      <p className="text-slate-500">{a.parentPhone} • {a.parentEmail}</p>
                    </td>
                    <td className="p-3">{a.previousSchool || '—'} {a.previousMarks ? `(${a.previousMarks})` : ''}</td>
                    <td className="p-3"><StatusBadge status={a.status} /></td>
                    <td className="p-3 text-right space-x-1.5">
                      {a.status !== 'ENROLLED' && hasPermission('admissions.edit') && (
                        <>
                          {a.status !== 'APPROVED' && (
                            <button onClick={() => updateStatus(a.id, 'APPROVED', true)} className={btnSecondary}>
                              <UserCheck className="h-3 w-3" /> Verify & Approve
                            </button>
                          )}
                          {hasPermission('admissions.approve') && (
                            <button
                              onClick={() => {
                                const cls = classes.find((c) => c.name === a.applyingForClass) || classes[0];
                                setTarget({ classId: cls?.id || '', sectionId: cls?.sections?.[0]?.id || '' });
                                setConvertModal(a);
                              }}
                              className={btnPrimary}
                            >
                              <UserPlus className="h-3 w-3" /> Convert to Student
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!convertModal} onClose={() => setConvertModal(null)} title={`Enroll ${convertModal?.applicantName}`}>
        <form onSubmit={handleConvert} className="space-y-4">
          <p className="text-xs text-slate-600">
            This will generate an official Admission Number, Student ID, and create linked Student & Parent records.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assign Class</label>
            <select
              className={inputCls}
              value={target.classId}
              onChange={(e) => {
                const cid = e.target.value;
                const secs = classes.find((c) => c.id === cid)?.sections || [];
                setTarget({ classId: cid, sectionId: secs[0]?.id || '' });
              }}
            >
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assign Section</label>
            <select className={inputCls} value={target.sectionId} onChange={(e) => setTarget({ ...target, sectionId: e.target.value })}>
              {activeSections.map((s: any) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
            </select>
          </div>
          <button type="submit" className={btnPrimary}>Confirm & Enroll Student</button>
        </form>
      </Modal>
    </div>
  );
}

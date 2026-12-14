import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Plus, Send } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function HomeworkPage() {
  const { user, hasPermission } = useAuth();
  const [assignments, setAssignments] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [createModal, setCreateModal] = useState(false);
  const [submitModal, setSubmitModal] = useState<any>(null);
  const [gradeModal, setGradeModal] = useState<any>(null);

  const [form, setForm] = useState({ title: '', description: '', classId: '', subjectId: '', dueDate: '', maxMarks: 20 });
  const [subText, setSubText] = useState('');
  const [gradeForm, setGradeForm] = useState({ marks: 18, feedback: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [hw, acad] = await Promise.all([api.get('/homework'), api.get('/academics/overview')]);
      setAssignments(hw.assignments || []);
      setClasses(acad.classes || []);
      setSubjects(acad.subjects || []);
      if (acad.classes?.length && !form.classId) {
        setForm((p) => ({ ...p, classId: acad.classes[0].id, subjectId: acad.subjects?.[0]?.id || '' }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/homework', form);
    setCreateModal(false);
    load();
  };

  const handleSubmitHw = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/homework/${submitModal.id}/submit`, { content: subText });
    setSubmitModal(null);
    setSubText('');
    load();
  };

  const handleGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.patch(`/homework/submissions/${gradeModal.id}/grade`, gradeForm);
    setGradeModal(null);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Homework & Assignments"
        subtitle="Teachers create assignments; students submit work and receive grades & feedback"
        actions={
          hasPermission('homework.create') && user?.role !== 'STUDENT' && (
            <button onClick={() => setCreateModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Create Assignment
            </button>
          )
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <Card key={a.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="rounded bg-sky-100 px-2 py-0.5 font-semibold text-sky-800">{a.subject?.name}</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700">{a.schoolClass?.name}</span>
                    <span className="text-slate-500">By {a.teacher?.firstName} {a.teacher?.lastName}</span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-[#0f294a]">{a.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{a.description}</p>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold text-amber-700">Due: {formatDate(a.dueDate)}</p>
                  <p className="text-slate-500">Max Marks: {a.maxMarks}</p>
                  {user?.role === 'STUDENT' && (
                    <button onClick={() => setSubmitModal(a)} className={`${btnPrimary} mt-2 text-xs px-3 py-1.5`}>
                      <Send className="h-3.5 w-3.5" /> Submit Work
                    </button>
                  )}
                </div>
              </div>

              {a.submissions?.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-xs font-semibold text-slate-700 mb-2">Student Submissions ({a.submissions.length})</p>
                  <div className="space-y-2">
                    {a.submissions.map((s: any) => (
                      <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                        <div>
                          <span className="font-semibold text-[#0f294a]">{s.student?.firstName} {s.student?.lastName}</span>
                          <span className="ml-2 text-slate-500">— {s.content}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={s.status} />
                          {s.marks !== null && <span className="font-bold text-emerald-700">{s.marks}/{a.maxMarks}</span>}
                          {user?.role !== 'STUDENT' && hasPermission('homework.edit') && (
                            <button
                              onClick={() => {
                                setGradeModal(s);
                                setGradeForm({ marks: s.marks ?? a.maxMarks, feedback: s.feedback || '' });
                              }}
                              className={btnSecondary}
                            >
                              Grade
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Create New Assignment">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required className={inputCls} placeholder="Assignment Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className={inputCls} value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input type="date" required className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            <input type="number" required className={inputCls} placeholder="Max Marks" value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: Number(e.target.value) })} />
          </div>
          <textarea rows={3} required className={inputCls} placeholder="Instructions & details..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className={btnPrimary}><FileText className="h-4 w-4" /> Publish Assignment</button>
        </form>
      </Modal>

      <Modal open={!!submitModal} onClose={() => setSubmitModal(null)} title={`Submit: ${submitModal?.title}`}>
        <form onSubmit={handleSubmitHw} className="space-y-3">
          <textarea rows={4} required className={inputCls} placeholder="Enter your assignment notes / solution summary..." value={subText} onChange={(e) => setSubText(e.target.value)} />
          <button type="submit" className={btnPrimary}><CheckCircle2 className="h-4 w-4" /> Submit Assignment</button>
        </form>
      </Modal>

      <Modal open={!!gradeModal} onClose={() => setGradeModal(null)} title="Grade Submission">
        <form onSubmit={handleGrade} className="space-y-3">
          <input type="number" required className={inputCls} placeholder="Marks" value={gradeForm.marks} onChange={(e) => setGradeForm({ ...gradeForm, marks: Number(e.target.value) })} />
          <textarea rows={3} className={inputCls} placeholder="Teacher feedback..." value={gradeForm.feedback} onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })} />
          <button type="submit" className={btnPrimary}>Save Grade</button>
        </form>
      </Modal>
    </div>
  );
}

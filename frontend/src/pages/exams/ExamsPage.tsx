import React, { useEffect, useState } from 'react';
import { Award, BarChart3, CheckCircle2, Plus, Printer, Save } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDate, printCurrentPage } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function ExamsPage() {
  const { hasPermission } = useAuth();
  const [exams, setExams] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedExam, setSelectedExam] = useState<any>(null);
  const [resultsData, setResultsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<'OVERVIEW' | 'MARKS' | 'RESULTS'>('OVERVIEW');
  const [createModal, setCreateModal] = useState(false);
  const [cardModal, setCardModal] = useState<any>(null);

  const [examForm, setExamForm] = useState({ name: '', examType: 'UNIT_TEST', classId: '', startDate: '', endDate: '', description: '' });
  const [marksSubjectId, setMarksSubjectId] = useState('');
  const [marksSheet, setMarksSheet] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  const loadExams = async () => {
    setLoading(true);
    try {
      const [exRes, acad] = await Promise.all([api.get('/exams'), api.get('/academics/overview')]);
      setExams(exRes.exams || []);
      setClasses(acad.classes || []);
      setSubjects(acad.subjects || []);
      if (exRes.exams?.length && !selectedExam) {
        setSelectedExam(exRes.exams[0]);
      }
      if (acad.classes?.length && !examForm.classId) {
        setExamForm((p) => ({ ...p, classId: acad.classes[0].id }));
      }
      if (acad.subjects?.length && !marksSubjectId) {
        setMarksSubjectId(acad.subjects[0].id);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExams();
  }, []);

  useEffect(() => {
    if (!selectedExam) return;
    api.get(`/exams/${selectedExam.id}/results`).then(setResultsData);
  }, [selectedExam]);

  useEffect(() => {
    if (!selectedExam || !marksSubjectId || tab !== 'MARKS') return;
    api.get(`/exams/${selectedExam.id}/marks?subjectId=${marksSubjectId}`).then((res) => {
      const rows = (res.students || []).map((stu: any) => {
        const m = res.markMap?.[`${stu.id}-${marksSubjectId}`];
        return {
          studentId: stu.id,
          name: `${stu.firstName} ${stu.lastName}`,
          admissionNumber: stu.admissionNumber,
          section: stu.section?.name,
          obtainedMarks: m ? m.obtainedMarks : 0,
          isAbsent: m ? m.isAbsent : false,
        };
      });
      setMarksSheet(rows);
    });
  }, [selectedExam, marksSubjectId, tab]);

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/exams', examForm);
    setCreateModal(false);
    loadExams();
  };

  const handleSaveMarks = async () => {
    await api.post(`/exams/${selectedExam.id}/marks`, {
      subjectId: marksSubjectId,
      maxMarks: 100,
      entries: marksSheet.map((m) => ({
        studentId: m.studentId,
        obtainedMarks: Number(m.obtainedMarks),
        isAbsent: m.isAbsent,
      })),
    });
    setMsg('Marks saved! Click "Generate & Publish Results" to update report cards.');
  };

  const handlePublishResults = async () => {
    const res = await api.post(`/exams/${selectedExam.id}/generate-results`);
    setMsg(res.message);
    api.get(`/exams/${selectedExam.id}/results`).then(setResultsData);
    loadExams();
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Examinations & Results"
        subtitle="Exam scheduling, marks entry, automated grading, class performance analytics & printable report cards"
        actions={
          hasPermission('exams.create') && (
            <button onClick={() => setCreateModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Create Examination
            </button>
          )
        }
      />

      {msg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      {/* Exam Selector & Tabs */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-slate-600">Select Examination:</label>
            <select
              className={`${inputCls} max-w-xs`}
              value={selectedExam?.id || ''}
              onChange={(e) => setSelectedExam(exams.find((x) => x.id === e.target.value))}
            >
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.schoolClass?.name || 'All Classes'}) — {ex.status}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            {['OVERVIEW', 'MARKS', 'RESULTS'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t as any)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  tab === t ? 'bg-[#0f294a] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t === 'OVERVIEW' ? 'Schedule & Timetable' : t === 'MARKS' ? 'Marks Entry' : 'Report Cards & Analytics'}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {selectedExam && tab === 'OVERVIEW' && (
        <Card title={`${selectedExam.name} — Timetable`} subtitle={`${formatDate(selectedExam.startDate)} to ${formatDate(selectedExam.endDate)}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Timing</th>
                  <th className="p-3">Room</th>
                  <th className="p-3">Max / Pass Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(selectedExam.schedules || []).map((s: any) => (
                  <tr key={s.id}>
                    <td className="p-3 font-semibold text-[#0f294a]">{s.subject?.name}</td>
                    <td className="p-3">{formatDate(s.examDate)}</td>
                    <td className="p-3">{s.startTime} – {s.endTime}</td>
                    <td className="p-3">{s.room || 'Main Hall'}</td>
                    <td className="p-3">{s.maxMarks} / {s.passingMarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedExam && tab === 'MARKS' && (
        <Card
          title="Marks Entry Sheet"
          actions={
            <div className="flex gap-2">
              <select className={inputCls} value={marksSubjectId} onChange={(e) => setMarksSubjectId(e.target.value)}>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              {hasPermission('exams.create') && (
                <button onClick={handleSaveMarks} className={btnPrimary}>
                  <Save className="h-4 w-4" /> Save Marks
                </button>
              )}
              {hasPermission('exams.approve') && (
                <button onClick={handlePublishResults} className={btnSecondary}>
                  <Award className="h-4 w-4" /> Generate Results
                </button>
              )}
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Admission No</th>
                  <th className="p-3">Student</th>
                  <th className="p-3">Section</th>
                  <th className="p-3">Obtained Marks (out of 100)</th>
                  <th className="p-3">Absent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {marksSheet.map((row, idx) => (
                  <tr key={row.studentId}>
                    <td className="p-3 font-mono">{row.admissionNumber}</td>
                    <td className="p-3 font-semibold">{row.name}</td>
                    <td className="p-3">{row.section}</td>
                    <td className="p-3">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        disabled={row.isAbsent}
                        className={`${inputCls} max-w-[110px]`}
                        value={row.obtainedMarks}
                        onChange={(e) =>
                          setMarksSheet((prev) => prev.map((r, i) => (i === idx ? { ...r, obtainedMarks: e.target.value } : r)))
                        }
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={row.isAbsent}
                        onChange={(e) =>
                          setMarksSheet((prev) => prev.map((r, i) => (i === idx ? { ...r, isAbsent: e.target.checked } : r)))
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedExam && tab === 'RESULTS' && resultsData && (
        <div className="space-y-6">
          <Card title="Subject-Wise Performance Analytics" subtitle="Average percentage & pass rate">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resultsData.subjectPerformance || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="avgPercentage" name="Avg %" fill="#0f294a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="passRate" name="Pass Rate %" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card title="Published Student Report Cards">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b bg-slate-50 uppercase text-slate-500">
                  <tr>
                    <th className="p-3">Rank</th>
                    <th className="p-3">Student</th>
                    <th className="p-3">Class</th>
                    <th className="p-3">Marks</th>
                    <th className="p-3">Percentage</th>
                    <th className="p-3">Grade</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Report Card</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(resultsData.reportCards || []).map((rc: any) => (
                    <tr key={rc.id}>
                      <td className="p-3 font-bold text-[#0f294a]">#{rc.rankInClass}</td>
                      <td className="p-3 font-semibold">{rc.student?.firstName} {rc.student?.lastName}</td>
                      <td className="p-3">{rc.student?.schoolClass?.name}-{rc.student?.section?.name}</td>
                      <td className="p-3">{rc.totalObtained} / {rc.totalMaxMarks}</td>
                      <td className="p-3 font-bold">{rc.percentage}%</td>
                      <td className="p-3 font-bold text-sky-700">{rc.overallGrade}</td>
                      <td className="p-3"><StatusBadge status={rc.resultStatus} /></td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => setCardModal(rc)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[#0f294a] hover:bg-sky-50 cursor-pointer"
                        >
                          <Printer className="h-3 w-3" /> View / Print
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Create Exam Modal */}
      <Modal open={createModal} onClose={() => setCreateModal(false)} title="Create Examination">
        <form onSubmit={handleCreateExam} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Exam Title</label>
            <input required className={inputCls} value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} placeholder="e.g. Annual Examination 2027" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select className={inputCls} value={examForm.examType} onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}>
                <option value="UNIT_TEST">Unit Test</option>
                <option value="MID_TERM">Mid Term</option>
                <option value="FINAL">Final</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Class</label>
              <select className={inputCls} value={examForm.classId} onChange={(e) => setExamForm({ ...examForm, classId: e.target.value })}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <input type="date" required className={inputCls} value={examForm.startDate} onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">End Date</label>
              <input type="date" required className={inputCls} value={examForm.endDate} onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })} />
            </div>
          </div>
          <button type="submit" className={btnPrimary}>Create Exam</button>
        </form>
      </Modal>

      {/* Printable Report Card Modal */}
      <Modal open={!!cardModal} onClose={() => setCardModal(null)} title="Official Student Report Card" maxWidth="max-w-2xl">
        {cardModal && (
          <div className="space-y-4 text-xs">
            <div className="border-b pb-3 flex justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0f294a]">DEMO SCHOOL — REPORT CARD</h2>
                <p className="text-slate-500">{selectedExam?.name}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-[#0f294a]">Rank #{cardModal.rankInClass}</p>
                <StatusBadge status={cardModal.resultStatus} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg">
              <p><strong>Student:</strong> {cardModal.student?.firstName} {cardModal.student?.lastName}</p>
              <p><strong>Admission No:</strong> {cardModal.student?.admissionNumber}</p>
              <p><strong>Class:</strong> {cardModal.student?.schoolClass?.name} - {cardModal.student?.section?.name}</p>
              <p><strong>Overall Grade:</strong> {cardModal.overallGrade} ({cardModal.percentage}%)</p>
            </div>
            <table className="w-full text-left border">
              <thead className="bg-slate-100">
                <tr>
                  <th className="p-2 border">Subject</th>
                  <th className="p-2 border">Max Marks</th>
                  <th className="p-2 border">Obtained</th>
                  <th className="p-2 border">Grade</th>
                </tr>
              </thead>
              <tbody>
                {(resultsData?.marks || [])
                  .filter((m: any) => m.studentId === cardModal.studentId)
                  .map((m: any) => (
                    <tr key={m.id}>
                      <td className="p-2 border font-medium">{m.subject?.name}</td>
                      <td className="p-2 border">{m.maxMarks}</td>
                      <td className="p-2 border font-semibold">{m.isAbsent ? 'AB' : m.obtainedMarks}</td>
                      <td className="p-2 border">{m.grade}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="text-slate-600"><strong>Teacher Remarks:</strong> {cardModal.teacherRemarks}</p>
            <div className="flex justify-end no-print">
              <button onClick={printCurrentPage} className={btnPrimary}>
                <Printer className="h-4 w-4" /> Print Report Card
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

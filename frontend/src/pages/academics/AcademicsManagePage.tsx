import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

const DAYS = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function AcademicsManagePage() {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<any>(null);
  const [timetable, setTimetable] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [loading, setLoading] = useState(true);

  const [slotModal, setSlotModal] = useState(false);
  const [slotErr, setSlotErr] = useState('');
  const [slotForm, setSlotForm] = useState({
    dayOfWeek: 1,
    periodNo: 1,
    subjectId: '',
    teacherId: '',
    startTime: '08:30',
    endTime: '09:15',
    classroom: 'R-101',
  });

  const [holidayModal, setHolidayModal] = useState(false);
  const [holidayForm, setHolidayForm] = useState({ title: '', date: '', type: 'HOLIDAY', description: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/academics/overview');
      setData(res);
      if (res.classes?.length && !classId) {
        const target = res.classes.find((c: any) => c.name === 'Class 10') || res.classes[0];
        setClassId(target.id);
        setSectionId(target.sections?.[0]?.id || '');
      }
      if (res.subjects?.length && !slotForm.subjectId) {
        setSlotForm((p) => ({ ...p, subjectId: res.subjects[0].id, teacherId: res.teachers?.[0]?.id || '' }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!classId || !sectionId) return;
    api.get(`/academics/timetable?classId=${classId}&sectionId=${sectionId}`).then((res) => setTimetable(res.entries || []));
  }, [classId, sectionId]);

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setSlotErr('');
    try {
      await api.post('/academics/timetable', { ...slotForm, classId, sectionId });
      setSlotModal(false);
      const res = await api.get(`/academics/timetable?classId=${classId}&sectionId=${sectionId}`);
      setTimetable(res.entries || []);
    } catch (err: any) {
      setSlotErr(err.message || 'Conflict detected');
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/academics/holidays', holidayForm);
    setHolidayModal(false);
    load();
  };

  if (loading || !data) return <LoadingSpinner />;
  const activeSections = data.classes.find((c: any) => c.id === classId)?.sections || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Classes, Timetable & Academic Calendar"
        subtitle="Manage classes, sections, subjects, conflict-free timetables & school holidays"
        actions={
          hasPermission('academics.create') && (
            <div className="flex gap-2">
              <button onClick={() => setHolidayModal(true)} className={btnSecondary}>
                <Calendar className="h-4 w-4" /> Add Holiday / Event
              </button>
              <button onClick={() => setSlotModal(true)} className={btnPrimary}>
                <Plus className="h-4 w-4" /> Assign Period
              </button>
            </div>
          )
        }
      />

      {/* Conflict-Protected Timetable */}
      <Card
        title="Weekly Class Timetable"
        subtitle="Automatic conflict detection prevents double-booking teachers or classrooms"
        actions={
          <div className="flex gap-2">
            <select
              className={inputCls}
              value={classId}
              onChange={(e) => {
                const cid = e.target.value;
                setClassId(cid);
                const secs = data.classes.find((c: any) => c.id === cid)?.sections || [];
                setSectionId(secs[0]?.id || '');
              }}
            >
              {data.classes.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className={inputCls} value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              {activeSections.map((s: any) => <option key={s.id} value={s.id}>Sec {s.name} ({s.roomNumber})</option>)}
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600">
                <th className="border border-slate-200 p-2.5">Day</th>
                {[1, 2, 3, 4, 5, 6].map((p) => (
                  <th key={p} className="border border-slate-200 p-2.5">Period {p}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6].map((day) => (
                <tr key={day}>
                  <td className="border border-slate-200 p-2.5 font-semibold bg-slate-50/70 text-[#0f294a]">{DAYS[day]}</td>
                  {[1, 2, 3, 4, 5, 6].map((p) => {
                    const slot = timetable.find((t) => t.dayOfWeek === day && t.periodNo === p);
                    return (
                      <td key={p} className="border border-slate-200 p-2.5 align-top">
                        {slot ? (
                          <div>
                            <p className="font-bold text-[#0f294a]">{slot.subject?.name}</p>
                            <p className="text-[11px] text-slate-600">{slot.teacher?.firstName} {slot.teacher?.lastName}</p>
                            <p className="text-[10px] text-sky-700 mt-0.5 flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {slot.startTime}-{slot.endTime} • {slot.classroom}
                            </p>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Classes & Sections Allocation">
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {data.classes.map((c: any) => (
              <div key={c.id} className="rounded-lg border border-slate-100 p-3 text-xs flex justify-between items-center">
                <div>
                  <p className="font-bold text-[#0f294a]">{c.name}</p>
                  <p className="text-slate-500">
                    Sections: {c.sections.map((s: any) => `${s.name} (${s._count?.students || 0})`).join(', ')}
                  </p>
                </div>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-700">
                  {c._count?.students || 0} Students
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Academic Calendar & Holidays">
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {data.holidays.map((h: any) => (
              <div key={h.id} className="rounded-lg border border-slate-100 p-3 text-xs flex justify-between items-start">
                <div>
                  <p className="font-bold text-[#0f294a]">{h.title}</p>
                  <p className="text-slate-500">{h.description}</p>
                </div>
                <span className="rounded bg-sky-50 px-2 py-0.5 font-medium text-sky-700 whitespace-nowrap">
                  {formatDate(h.date)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Modal open={slotModal} onClose={() => setSlotModal(false)} title="Assign Timetable Period (Conflict Guard)">
        <form onSubmit={handleSaveSlot} className="space-y-4">
          {slotErr && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">{slotErr}</div>}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Day</label>
              <select className={inputCls} value={slotForm.dayOfWeek} onChange={(e) => setSlotForm({ ...slotForm, dayOfWeek: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5, 6].map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Period (1–8)</label>
              <input type="number" min={1} max={8} className={inputCls} value={slotForm.periodNo} onChange={(e) => setSlotForm({ ...slotForm, periodNo: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
              <select className={inputCls} value={slotForm.subjectId} onChange={(e) => setSlotForm({ ...slotForm, subjectId: e.target.value })}>
                {data.subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Teacher</label>
              <select className={inputCls} value={slotForm.teacherId} onChange={(e) => setSlotForm({ ...slotForm, teacherId: e.target.value })}>
                {data.teachers.map((t: any) => <option key={t.id} value={t.id}>{t.firstName} {t.lastName} ({t.department})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Time</label>
              <input className={inputCls} value={slotForm.startTime} onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Classroom</label>
              <input className={inputCls} value={slotForm.classroom} onChange={(e) => setSlotForm({ ...slotForm, classroom: e.target.value })} />
            </div>
          </div>
          <button type="submit" className={btnPrimary}>Save Period</button>
        </form>
      </Modal>

      <Modal open={holidayModal} onClose={() => setHolidayModal(false)} title="Add Holiday / School Event">
        <form onSubmit={handleAddHoliday} className="space-y-4">
          <input required className={inputCls} placeholder="Event / Holiday Title" value={holidayForm.title} onChange={(e) => setHolidayForm({ ...holidayForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" required className={inputCls} value={holidayForm.date} onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })} />
            <select className={inputCls} value={holidayForm.type} onChange={(e) => setHolidayForm({ ...holidayForm, type: e.target.value })}>
              <option value="HOLIDAY">Holiday</option>
              <option value="EVENT">Event</option>
              <option value="VACATION">Vacation</option>
            </select>
          </div>
          <input className={inputCls} placeholder="Description" value={holidayForm.description} onChange={(e) => setHolidayForm({ ...holidayForm, description: e.target.value })} />
          <button type="submit" className={btnPrimary}>Add to Calendar</button>
        </form>
      </Modal>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Send } from 'lucide-react';
import { api } from '../../lib/api';
import { btnPrimary, inputCls } from '../../components/ui';

export function AdmissionsPage() {
  const [info, setInfo] = useState<any>(null);
  const [classes, setClasses] = useState<string[]>([]);
  const [form, setForm] = useState({
    applicantName: '',
    gender: 'Male',
    dateOfBirth: '',
    applyingForClass: 'Class 1',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    address: '',
    previousSchool: '',
    previousMarks: '',
    isFullApplication: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ applicationNo: string; message: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/public/home').then((res) => {
      setInfo(res.content?.ADMISSION_INFO);
      setClasses((res.classes || []).map((c: any) => c.name));
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await api.post('/public/admission-enquiry', form);
      setResult({ applicationNo: res.applicationNo, message: res.message });
    } catch (err: any) {
      setError(err.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-600">Admissions 2026–2027</span>
          <h1 className="text-3xl font-bold text-[#0f294a] mt-1">{info?.title || 'Join Demo School'}</h1>
          <p className="mt-2 text-sm text-slate-600">{info?.subtitle}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
          <h3 className="text-sm font-bold text-[#0f294a] flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-sky-600" /> Admission Process
          </h3>
          <ol className="space-y-2.5 text-xs text-slate-700 list-decimal list-inside">
            {(info?.body?.steps || []).map((s: string, i: number) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h3 className="text-sm font-bold text-[#0f294a]">Required Documents</h3>
          <ul className="space-y-2">
            {(info?.body?.documentsRequired || []).map((d: string, i: number) => (
              <li key={i} className="flex items-center gap-2 text-xs text-slate-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {d}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-bold text-[#0f294a] mb-1">Online Admission Enquiry & Application Form</h2>
          <p className="text-xs text-slate-500 mb-6">
            Applications submitted here flow directly into the School Admissions Desk ERP for review and enrollment.
          </p>

          {result ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
              <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-bold text-emerald-900">Application Received!</h3>
              <p className="text-sm text-emerald-800">{result.message}</p>
              <p className="text-sm font-bold text-[#0f294a]">Reference No: {result.applicationNo}</p>
              <button onClick={() => setResult(null)} className="mt-3 text-xs font-semibold text-sky-700 underline">
                Submit another enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    required
                    className={inputCls}
                    value={form.applicantName}
                    onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                    placeholder="e.g. Aarohi Nair"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Applying For Class *</label>
                  <select
                    className={inputCls}
                    value={form.applyingForClass}
                    onChange={(e) => setForm({ ...form, applyingForClass: e.target.value })}
                  >
                    {(classes.length ? classes : ['Nursery', 'KG', 'Class 1', 'Class 5', 'Class 8', 'Class 10']).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Gender *</label>
                  <select
                    className={inputCls}
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    className={inputCls}
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Parent / Guardian Name *</label>
                  <input
                    required
                    className={inputCls}
                    value={form.parentName}
                    onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Parent Phone *</label>
                  <input
                    required
                    className={inputCls}
                    value={form.parentPhone}
                    onChange={(e) => setForm({ ...form, parentPhone: e.target.value })}
                    placeholder="+91 98450 00000"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Parent Email *</label>
                  <input
                    type="email"
                    required
                    className={inputCls}
                    value={form.parentEmail}
                    onChange={(e) => setForm({ ...form, parentEmail: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Previous School</label>
                  <input
                    className={inputCls}
                    value={form.previousSchool}
                    onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Residential Address *</label>
                <textarea
                  rows={2}
                  required
                  className={inputCls}
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                />
              </div>
              <button type="submit" disabled={submitting} className={btnPrimary}>
                <Send className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Submit Online Application'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

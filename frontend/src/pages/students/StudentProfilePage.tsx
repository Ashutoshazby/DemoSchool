import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, Upload, UserX } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate, printCurrentPage } from '../../lib/utils';
import { Card, LoadingSpinner, StatusBadge, btnPrimary, btnSecondary } from '../../components/ui';

export function StudentProfilePage() {
  const { id } = useParams();
  const { hasPermission } = useAuth();
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = () => {
    setLoading(true);
    api.get(`/students/${id}`).then((res) => setStudent(res.student)).finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', file.name);
      await api.post(`/students/${id}/documents`, fd);
      load();
    } finally {
      setUploading(false);
    }
  };

  const handleTransfer = async (status: 'TRANSFERRED' | 'WITHDRAWN') => {
    await api.post(`/students/${id}/transfer`, { status });
    load();
  };

  if (loading) return <LoadingSpinner />;
  if (!student) return <div className="p-8 text-slate-500">Student record not found.</div>;

  const presentDays = (student.attendances || []).filter((a: any) => a.status === 'PRESENT' || a.status === 'LATE').length;
  const attPct = student.attendances?.length ? Math.round((presentDays / student.attendances.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link to="/erp/students" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0f294a]">
          <ArrowLeft className="h-4 w-4" /> Back to Student Directory
        </Link>
        <div className="flex flex-wrap gap-2">
          <button onClick={printCurrentPage} className={btnSecondary}>
            <Printer className="h-4 w-4" /> Print Student Profile
          </button>
          {hasPermission('students.edit') && student.status === 'ACTIVE' && (
            <button onClick={() => handleTransfer('TRANSFERRED')} className={btnSecondary}>
              <UserX className="h-4 w-4" /> Mark Transferred
            </button>
          )}
        </div>
      </div>

      {/* Printable Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0f294a] text-xl font-bold text-white">
              {student.firstName[0]}{student.lastName[0]}
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-bold text-[#0f294a]">{student.firstName} {student.lastName}</h1>
                <StatusBadge status={student.status} />
              </div>
              <p className="text-sm text-slate-600 mt-0.5">
                {student.schoolClass?.name} • Section {student.section?.name} • Roll #{student.rollNumber || '-'}
              </p>
              <p className="text-xs font-mono text-slate-500 mt-0.5">
                Admission No: {student.admissionNumber} | Student ID: {student.studentIdCode}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-500">
            <p className="font-semibold text-[#0f294a]">Demo School</p>
            <p>Session: {student.session?.name}</p>
            <p>Admitted: {formatDate(student.admissionDate)}</p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-6 pt-5 text-xs">
          <div className="space-y-1.5">
            <p className="font-bold uppercase text-slate-400">Personal Details</p>
            <p><span className="text-slate-500">DOB:</span> {formatDate(student.dateOfBirth)}</p>
            <p><span className="text-slate-500">Gender:</span> {student.gender}</p>
            <p><span className="text-slate-500">Blood Group:</span> {student.bloodGroup || '—'}</p>
            <p><span className="text-slate-500">Previous School:</span> {student.previousSchool || '—'}</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-bold uppercase text-slate-400">Parent & Emergency</p>
            {student.parents?.map((sp: any) => (
              <div key={sp.parentId}>
                <p className="font-semibold text-slate-800">{sp.parent.fullName} ({sp.parent.relationship})</p>
                <p className="text-slate-600">{sp.parent.phone} • {sp.parent.email || '—'}</p>
              </div>
            ))}
            <p className="pt-1"><span className="text-slate-500">Emergency:</span> {student.emergencyName} ({student.emergencyPhone})</p>
          </div>
          <div className="space-y-1.5">
            <p className="font-bold uppercase text-slate-400">Address & Transport</p>
            <p>{student.address}, {student.city}, {student.state} {student.postalCode}</p>
            <p className="pt-1">
              <span className="text-slate-500">Transport:</span>{' '}
              {student.transportAlloc ? `${student.transportAlloc.route.routeName} (${student.transportAlloc.stopName})` : 'Self / Not Allocated'}
            </p>
            <p><span className="text-slate-500">Recent Attendance:</span> <strong className="text-emerald-700">{attPct}%</strong></p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Fee Invoices Summary">
          <div className="space-y-2.5">
            {(student.feeInvoices || []).slice(0, 6).map((inv: any) => (
              <div key={inv.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs">
                <div>
                  <p className="font-semibold text-[#0f294a]">{inv.invoiceNumber} — {inv.billingPeriod}</p>
                  <p className="text-slate-500">Due: {formatDate(inv.dueDate)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(inv.totalAmount)} <span className="text-slate-400 font-normal">(Paid {formatCurrency(inv.paidAmount)})</span></p>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Documents & Report Cards"
          actions={
            hasPermission('students.edit') && (
              <label className={`${btnPrimary} cursor-pointer text-xs px-3 py-1.5 no-print`}>
                <Upload className="h-3.5 w-3.5" /> {uploading ? 'Uploading...' : 'Upload Document'}
                <input type="file" className="hidden" onChange={handleFileUpload} />
              </label>
            )
          }
        >
          <div className="space-y-3 text-xs">
            {(student.reportCards || []).map((rc: any) => (
              <div key={rc.id} className="flex items-center justify-between rounded-lg bg-sky-50 border border-sky-100 px-3 py-2">
                <div>
                  <p className="font-semibold text-[#0f294a]">{rc.exam?.name}</p>
                  <p className="text-slate-500">Rank #{rc.rankInClass} • Grade {rc.overallGrade}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sky-700">{rc.percentage}%</p>
                  <StatusBadge status={rc.resultStatus} />
                </div>
              </div>
            ))}
            {(student.documents || []).map((doc: any) => (
              <div key={doc.id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                <span>{doc.title}</span>
                <a href={doc.fileUrl} target="_blank" rel="noreferrer" className="text-sky-700 font-medium underline">View</a>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

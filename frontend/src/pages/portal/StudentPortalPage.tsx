import React, { useEffect, useState } from 'react';
import { Award, Bell, BookOpen, CalendarCheck, CreditCard, FileText, Printer } from 'lucide-react';
import { api } from '../../lib/api';
import { formatCurrency, formatDate, printCurrentPage } from '../../lib/utils';
import { Card, LoadingSpinner, PageHeader, StatCard, StatusBadge, btnSecondary } from '../../components/ui';

export function StudentPortalPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/portal/student').then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!data?.student) return <div className="p-8 text-slate-500">Student profile not found.</div>;

  const { student, attendancePercentage, pendingFeeTotal, invoices, payments, reportCards, homework, notices, timetable, libraryTx, examSchedules } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Student Portal — ${student.firstName} ${student.lastName}`}
        subtitle={`${student.schoolClass?.name} • Section ${student.section?.name} • Admission No: ${student.admissionNumber}`}
        actions={
          <button onClick={printCurrentPage} className={btnSecondary}>
            <Printer className="h-4 w-4" /> Print Summary
          </button>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Attendance Rate" value={`${attendancePercentage}%`} subtext="Recent school days" icon={<CalendarCheck className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Pending Fees" value={formatCurrency(pendingFeeTotal)} subtext={`${invoices.length} invoices`} icon={<CreditCard className="h-5 w-5" />} tone="amber" />
        <StatCard label="Active Homework" value={homework.length} subtext="Class assignments" icon={<FileText className="h-5 w-5" />} tone="sky" />
        <StatCard label="Library Books" value={libraryTx.filter((t: any) => t.status !== 'RETURNED').length} subtext="Currently borrowed" icon={<BookOpen className="h-5 w-5" />} tone="navy" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Fee Status & Receipts">
          <div className="space-y-2.5 text-xs">
            {invoices.slice(0, 5).map((inv: any) => (
              <div key={inv.id} className="flex justify-between items-center rounded-lg border border-slate-100 p-3">
                <div>
                  <p className="font-semibold text-[#0f294a]">{inv.billingPeriod} ({inv.invoiceNumber})</p>
                  <p className="text-slate-500">Due {formatDate(inv.dueDate)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(inv.totalAmount)} (Paid {formatCurrency(inv.paidAmount)})</p>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
            {payments.slice(0, 3).map((p: any) => (
              <div key={p.id} className="flex justify-between text-emerald-700 bg-emerald-50 rounded-lg px-3 py-2">
                <span>Receipt {p.receiptNumber} ({p.paymentMode})</span>
                <span className="font-bold">{formatCurrency(p.amount)}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Examination Results & Timetable">
          <div className="space-y-3 text-xs">
            {reportCards.map((rc: any) => (
              <div key={rc.id} className="rounded-lg bg-sky-50 border border-sky-100 p-3 flex justify-between items-center">
                <div>
                  <p className="font-bold text-[#0f294a] flex items-center gap-1.5"><Award className="h-4 w-4 text-sky-600" /> {rc.exam?.name}</p>
                  <p className="text-slate-600">Rank #{rc.rankInClass} • Grade {rc.overallGrade}</p>
                </div>
                <div className="text-right">
                  <p className="text-base font-extrabold text-[#0f294a]">{rc.percentage}%</p>
                  <StatusBadge status={rc.resultStatus} />
                </div>
              </div>
            ))}
            <p className="font-semibold text-slate-700 pt-2">Upcoming Exam Schedule</p>
            {examSchedules.slice(0, 4).map((es: any) => (
              <div key={es.id} className="flex justify-between border-b border-slate-100 pb-1.5">
                <span>{es.subject?.name} ({es.exam?.name})</span>
                <span className="text-slate-500">{formatDate(es.examDate)} • {es.startTime}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Homework & Class Timetable">
          <div className="space-y-2.5 text-xs">
            {homework.slice(0, 4).map((h: any) => (
              <div key={h.id} className="rounded-lg border border-slate-100 p-3">
                <div className="flex justify-between font-semibold text-[#0f294a]">
                  <span>{h.subject?.name}: {h.title}</span>
                  <span className="text-amber-700">Due {formatDate(h.dueDate)}</span>
                </div>
                <p className="text-slate-500 mt-1">{h.description}</p>
              </div>
            ))}
            <p className="font-semibold text-slate-700 pt-2">Monday Periods Snapshot</p>
            <div className="grid grid-cols-2 gap-2">
              {timetable.filter((t: any) => t.dayOfWeek === 1).map((t: any) => (
                <div key={t.id} className="rounded bg-slate-50 px-2.5 py-1.5">
                  <span className="font-bold text-[#0f294a]">P{t.periodNo}: {t.subject?.name}</span>
                  <span className="block text-[10px] text-slate-500">{t.startTime}-{t.endTime}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="School Notices & Library">
          <div className="space-y-2.5 text-xs">
            {notices.slice(0, 4).map((n: any) => (
              <div key={n.id} className="rounded-lg bg-slate-50 p-2.5">
                <p className="font-semibold text-[#0f294a] flex items-center gap-1.5"><Bell className="h-3.5 w-3.5 text-sky-600" /> {n.title}</p>
                <p className="text-slate-500 mt-0.5 line-clamp-2">{n.content}</p>
              </div>
            ))}
            {libraryTx.map((tx: any) => (
              <div key={tx.id} className="flex justify-between items-center border-t pt-2">
                <span>Book: <strong>{tx.book?.title}</strong></span>
                <StatusBadge status={tx.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

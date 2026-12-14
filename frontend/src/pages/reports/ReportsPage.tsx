import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { api } from '../../lib/api';
import { downloadCsvBlob, printCurrentPage } from '../../lib/utils';
import { Card, LoadingSpinner, PageHeader, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

const REPORT_TYPES = [
  { key: 'student-admissions', label: 'Student Admission Report' },
  { key: 'student-attendance', label: 'Student Attendance Report' },
  { key: 'class-attendance', label: 'Class-wise Attendance Report' },
  { key: 'fee-collection', label: 'Fee Collection Report' },
  { key: 'pending-fees', label: 'Pending Fees & Defaulters' },
  { key: 'monthly-financial', label: 'Monthly Financial Report' },
  { key: 'income-expense', label: 'Income & Expense Statement' },
  { key: 'salary', label: 'Salary & Payroll Report' },
  { key: 'exam-results', label: 'Examination Results Report' },
  { key: 'student-performance', label: 'Student Performance Report' },
  { key: 'staff-attendance', label: 'Staff Attendance Report' },
  { key: 'library-inventory', label: 'Library Inventory Report' },
  { key: 'transport-allocation', label: 'Transport Allocation Report' },
];

export function ReportsPage() {
  const [selectedType, setSelectedType] = useState('fee-collection');
  const [classes, setClasses] = useState<any[]>([]);
  const [classId, setClassId] = useState('');
  const [search, setSearch] = useState('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/academics/overview').then((res) => setClasses(res.classes || []));
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (classId) q.set('classId', classId);
      const res = await api.get(`/reports/${selectedType}?${q.toString()}`);
      setReport(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [selectedType, classId]);

  const handleExportCsv = async () => {
    const token = localStorage.getItem('ds_token');
    try {
      const res = await fetch(`/api/reports/${selectedType}?format=csv${classId ? `&classId=${classId}` : ''}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('text/csv')) {
        const text = await res.text();
        downloadCsvBlob(`${selectedType}-report.csv`, text);
        return;
      }
    } catch {}
    if (report?.headers && report?.rows) {
      const csv = [report.headers, ...report.rows]
        .map((r: any[]) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');
      downloadCsvBlob(`${selectedType}-report.csv`, csv);
    }
  };

  const filteredRows = (report?.rows || []).filter((r: any[]) =>
    !search.trim() ? true : r.some((cell) => String(cell).toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics Center"
        subtitle="13 centralized operational, academic & financial reports with CSV export & printable PDF view"
        actions={
          <div className="flex gap-2">
            <button onClick={handleExportCsv} className={btnSecondary}>
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button onClick={printCurrentPage} className={btnPrimary}>
              <Printer className="h-4 w-4" /> Print / PDF
            </button>
          </div>
        }
      />

      <Card className="no-print">
        <div className="grid sm:grid-cols-3 gap-3">
          <select className={inputCls} value={selectedType} onChange={(e) => setSelectedType(e.target.value)}>
            {REPORT_TYPES.map((rt) => <option key={rt.key} value={rt.key}>{rt.label}</option>)}
          </select>
          <select className={inputCls} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input className={inputCls} placeholder="Search inside report..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </Card>

      <Card title={report?.title || 'Report'} subtitle={`${filteredRows.length} rows`}>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  {(report?.headers || []).map((h: string) => (
                    <th key={h} className="p-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.slice(0, 100).map((row: any[], idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-3">{String(cell ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Printer, RefreshCcw } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate, printCurrentPage } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, inputCls } from '../../components/ui';

export function PayrollPage() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<'PAYROLL' | 'STRUCTURES'>('PAYROLL');
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [structures, setStructures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [genModal, setGenModal] = useState(false);
  const [slipModal, setSlipModal] = useState<any>(null);
  const [genForm, setGenForm] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), workingDays: 26, bonus: 0 });

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, sRes] = await Promise.all([api.get('/payroll'), api.get('/payroll/structures')]);
      setPayrolls(pRes.payrolls || []);
      setStructures(sRes.structures || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/payroll/generate', genForm);
    setGenModal(false);
    load();
  };

  const handleMarkPaid = async (id: string) => {
    await api.patch(`/payroll/${id}/mark-paid`, { paymentMode: 'BANK_TRANSFER' });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salary & Payroll Management"
        subtitle="Dynamic salary calculation from employee salary structures, PF, allowances & leave deductions"
        actions={
          hasPermission('payroll.create') && (
            <button onClick={() => setGenModal(true)} className={btnPrimary}>
              <RefreshCcw className="h-4 w-4" /> Run Monthly Payroll
            </button>
          )
        }
      />

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button onClick={() => setTab('PAYROLL')} className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${tab === 'PAYROLL' ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Payroll History & Slips ({payrolls.length})
        </button>
        <button onClick={() => setTab('STRUCTURES')} className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${tab === 'STRUCTURES' ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Salary Structures ({structures.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'PAYROLL' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Slip #</th>
                  <th className="p-3">Employee</th>
                  <th className="p-3">Period</th>
                  <th className="p-3">Gross</th>
                  <th className="p-3">Deductions</th>
                  <th className="p-3">Net Salary</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payrolls.map((p) => {
                  const emp = p.teacher || p.staff;
                  return (
                    <tr key={p.id}>
                      <td className="p-3 font-mono font-semibold text-[#0f294a]">{p.slipNumber}</td>
                      <td className="p-3">
                        <p className="font-semibold">{emp?.firstName} {emp?.lastName}</p>
                        <p className="text-slate-400">{emp?.employeeId} • {emp?.department}</p>
                      </td>
                      <td className="p-3">{p.month}/{p.year} ({p.presentDays}/{p.workingDays}d)</td>
                      <td className="p-3">{formatCurrency(p.grossSalary)}</td>
                      <td className="p-3 text-rose-600">-{formatCurrency(p.pfDeduction + p.leaveDeduction + p.otherDeductions + p.advanceDeduction)}</td>
                      <td className="p-3 font-bold text-[#0f294a]">{formatCurrency(p.netSalary)}</td>
                      <td className="p-3"><StatusBadge status={p.status} /></td>
                      <td className="p-3 text-right space-x-2">
                        <button onClick={() => setSlipModal(p)} className="text-sky-700 hover:underline cursor-pointer">Slip</button>
                        {p.status === 'PENDING' && hasPermission('payroll.approve') && (
                          <button onClick={() => handleMarkPaid(p.id)} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-0.5 text-white cursor-pointer">
                            <CheckCircle2 className="h-3 w-3" /> Pay
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Employee</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Basic</th>
                  <th className="p-3">Allowances (HRA+DA+Misc)</th>
                  <th className="p-3">PF %</th>
                  <th className="p-3">Bank Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {structures.map((s) => {
                  const emp = s.teacher || s.staff;
                  return (
                    <tr key={s.id}>
                      <td className="p-3 font-semibold">{emp?.firstName} {emp?.lastName} ({emp?.employeeId})</td>
                      <td className="p-3">{s.employeeType}</td>
                      <td className="p-3">{formatCurrency(s.basicSalary)}</td>
                      <td className="p-3">{formatCurrency(s.hraAllowance + s.daAllowance + s.transportAllow + s.otherAllowance)}</td>
                      <td className="p-3">{s.pfPercent}%</td>
                      <td className="p-3 text-slate-500">{s.bankName} ({s.accountNumber})</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={genModal} onClose={() => setGenModal(false)} title="Run Dynamic Monthly Payroll">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Month (1-12)</label>
              <input type="number" min={1} max={12} required className={inputCls} value={genForm.month} onChange={(e) => setGenForm({ ...genForm, month: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
              <input type="number" required className={inputCls} value={genForm.year} onChange={(e) => setGenForm({ ...genForm, year: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Working Days</label>
              <input type="number" required className={inputCls} value={genForm.workingDays} onChange={(e) => setGenForm({ ...genForm, workingDays: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Festival / Performance Bonus</label>
              <input type="number" className={inputCls} value={genForm.bonus} onChange={(e) => setGenForm({ ...genForm, bonus: Number(e.target.value) })} />
            </div>
          </div>
          <button type="submit" className={btnPrimary}>Generate Salary Slips</button>
        </form>
      </Modal>

      <Modal open={!!slipModal} onClose={() => setSlipModal(null)} title="Employee Salary Slip">
        {slipModal && (
          <div className="space-y-4 text-xs">
            <div className="border-b pb-3 flex justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#0f294a]">DEMO SCHOOL — PAYSLIP</h2>
                <p className="text-slate-500">Period: {slipModal.month}/{slipModal.year}</p>
              </div>
              <p className="font-mono font-bold text-[#0f294a]">{slipModal.slipNumber}</p>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg grid grid-cols-2 gap-2">
              <p><strong>Employee:</strong> {(slipModal.teacher || slipModal.staff)?.firstName} {(slipModal.teacher || slipModal.staff)?.lastName}</p>
              <p><strong>Employee ID:</strong> {(slipModal.teacher || slipModal.staff)?.employeeId}</p>
              <p><strong>Present Days:</strong> {slipModal.presentDays} / {slipModal.workingDays}</p>
              <p><strong>Payment Date:</strong> {formatDate(slipModal.paymentDate)}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 border rounded-lg p-3">
              <div className="space-y-1">
                <p className="font-bold text-emerald-700">Earnings</p>
                <p>Basic Salary: {formatCurrency(slipModal.basicSalary)}</p>
                <p>Allowances: {formatCurrency(slipModal.totalAllowances)}</p>
                <p>Bonus: {formatCurrency(slipModal.bonus)}</p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-rose-700">Deductions</p>
                <p>Provident Fund: {formatCurrency(slipModal.pfDeduction)}</p>
                <p>Leave Deduction: {formatCurrency(slipModal.leaveDeduction)}</p>
                <p>Tax & Other: {formatCurrency(slipModal.otherDeductions + slipModal.advanceDeduction)}</p>
              </div>
            </div>
            <div className="flex justify-between items-center text-sm font-bold text-[#0f294a] border-t pt-3">
              <span>Net Salary Payable</span>
              <span>{formatCurrency(slipModal.netSalary)}</span>
            </div>
            <div className="flex justify-end no-print">
              <button onClick={printCurrentPage} className={btnPrimary}><Printer className="h-4 w-4" /> Print Salary Slip</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

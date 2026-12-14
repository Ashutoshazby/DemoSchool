import React, { useEffect, useState } from 'react';
import { CreditCard, FileText, Plus, Printer, RefreshCcw, RotateCcw } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate, printCurrentPage } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function FeesPage() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<'INVOICES' | 'STRUCTURES' | 'PAYMENTS' | 'DEFAULTERS' | 'DISCOUNTS'>('INVOICES');
  const [classes, setClasses] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [structures, setStructures] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [defaulters, setDefaulters] = useState<any[]>([]);
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [genModal, setGenModal] = useState(false);
  const [structModal, setStructModal] = useState(false);
  const [payModal, setPayModal] = useState<any>(null);
  const [receiptModal, setReceiptModal] = useState<any>(null);

  const [genForm, setGenForm] = useState({ classId: '', billingPeriod: 'January 2027', planType: 'MONTHLY', dueDate: '2027-01-10' });
  const [structForm, setStructForm] = useState({ classId: '', name: '', category: 'TUITION', amount: 3500, frequency: 'MONTHLY', isOptional: false });
  const [payForm, setPayForm] = useState({ amount: 0, paymentMode: 'UPI', transactionId: '', remarks: '' });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [acad, invRes, stRes, payRes, defRes, discRes] = await Promise.all([
        api.get('/academics/overview'),
        api.get(`/fees/invoices?${new URLSearchParams({ ...(statusFilter ? { status: statusFilter } : {}), ...(search ? { search } : {}) })}`),
        api.get('/fees/structures'),
        api.get('/fees/payments'),
        api.get('/fees/defaulters'),
        api.get('/fees/discounts'),
      ]);
      setClasses(acad.classes || []);
      if (acad.classes?.length && !genForm.classId) {
        setGenForm((p) => ({ ...p, classId: acad.classes[0].id }));
        setStructForm((p) => ({ ...p, classId: acad.classes[0].id }));
      }
      setInvoices(invRes.invoices || []);
      setStructures(stRes.structures || []);
      setPayments(payRes.payments || []);
      setDefaulters(defRes.defaulters || []);
      setDiscounts(discRes.discounts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const handleGenerateInvoices = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/fees/invoices/generate', genForm);
    setGenModal(false);
    loadAll();
  };

  const handleCreateStructure = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/fees/structures', { ...structForm, amount: Number(structForm.amount) });
    setStructModal(false);
    loadAll();
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.post('/fees/payments', {
      invoiceId: payModal.id,
      amount: Number(payForm.amount),
      paymentMode: payForm.paymentMode,
      transactionId: payForm.transactionId,
      remarks: payForm.remarks,
    });
    setPayModal(null);
    setReceiptModal(res.payment);
    loadAll();
  };

  const handleRefund = async (paymentId: string) => {
    const reason = window.prompt('Enter refund reason:', 'Excess fee adjustment');
    if (!reason) return;
    await api.post(`/fees/payments/${paymentId}/refund`, { reason });
    loadAll();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee & Account Management"
        subtitle="Dynamic fee structures, invoice generation, partial payments, discounts, fines & printable receipts"
        actions={
          <div className="flex flex-wrap gap-2">
            {hasPermission('fees.create') && (
              <>
                <button onClick={() => setStructModal(true)} className={btnSecondary}>
                  <Plus className="h-4 w-4" /> Add Fee Structure
                </button>
                <button onClick={() => setGenModal(true)} className={btnPrimary}>
                  <RefreshCcw className="h-4 w-4" /> Generate Dynamic Invoices
                </button>
              </>
            )}
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 no-print">
        {[
          { key: 'INVOICES', label: `Invoices (${invoices.length})` },
          { key: 'STRUCTURES', label: `Fee Structures (${structures.length})` },
          { key: 'PAYMENTS', label: `Payments & Receipts (${payments.length})` },
          { key: 'DEFAULTERS', label: `Defaulters (${defaulters.length})` },
          { key: 'DISCOUNTS', label: `Scholarships & Discounts (${discounts.length})` },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              tab === t.key ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'INVOICES' ? (
        <Card>
          <div className="flex flex-wrap gap-3 mb-4">
            <input
              className={`${inputCls} max-w-xs`}
              placeholder="Search invoice # or student..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadAll()}
            />
            <select className={`${inputCls} max-w-[180px]`} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIAL">Partial</option>
              <option value="OVERDUE">Overdue</option>
              <option value="PAID">Paid</option>
            </select>
            <button onClick={loadAll} className={btnSecondary}>Filter</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Invoice #</th>
                  <th className="p-3">Student</th>
                  <th className="p-3">Period</th>
                  <th className="p-3">Subtotal</th>
                  <th className="p-3">Discount / Fine</th>
                  <th className="p-3">Total / Paid</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => {
                  const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-semibold text-[#0f294a]">{inv.invoiceNumber}</td>
                      <td className="p-3">
                        <p className="font-semibold text-slate-900">{inv.student?.firstName} {inv.student?.lastName}</p>
                        <p className="text-slate-500">{inv.student?.admissionNumber} • {inv.student?.schoolClass?.name}</p>
                      </td>
                      <td className="p-3">{inv.billingPeriod}<br /><span className="text-slate-400">Due {formatDate(inv.dueDate)}</span></td>
                      <td className="p-3">{formatCurrency(inv.subtotal)}</td>
                      <td className="p-3">
                        <span className="text-emerald-700">-{formatCurrency(inv.discountAmount)}</span>
                        {inv.fineAmount > 0 && <span className="ml-1 text-rose-600">+{formatCurrency(inv.fineAmount)}</span>}
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-slate-900">{formatCurrency(inv.totalAmount)}</p>
                        <p className="text-slate-500">Paid: {formatCurrency(inv.paidAmount)}</p>
                      </td>
                      <td className="p-3"><StatusBadge status={inv.status} /></td>
                      <td className="p-3 text-right space-x-1.5">
                        {balance > 0 && hasPermission('fees.create') && (
                          <button
                            onClick={() => {
                              setPayModal(inv);
                              setPayForm({ amount: balance, paymentMode: 'UPI', transactionId: '', remarks: '' });
                            }}
                            className="inline-flex items-center gap-1 rounded bg-[#0f294a] px-2.5 py-1 text-white hover:bg-[#173a67] cursor-pointer"
                          >
                            <CreditCard className="h-3 w-3" /> Collect
                          </button>
                        )}
                        {inv.payments?.[0] && (
                          <button
                            onClick={() => setReceiptModal({ ...inv.payments[0], student: inv.student, invoice: inv })}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <FileText className="h-3 w-3" /> Receipt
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
      ) : tab === 'STRUCTURES' ? (
        <Card title="Class-Wise Dynamic Fee Structures">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Class</th>
                  <th className="p-3">Fee Head</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Frequency</th>
                  <th className="p-3">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {structures.map((st) => (
                  <tr key={st.id}>
                    <td className="p-3 font-semibold text-[#0f294a]">{st.schoolClass?.name}</td>
                    <td className="p-3">{st.name}</td>
                    <td className="p-3"><StatusBadge status={st.category} /></td>
                    <td className="p-3">{st.frequency}</td>
                    <td className="p-3 font-bold">{formatCurrency(st.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'PAYMENTS' ? (
        <Card title="Payment History & Refunds">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Receipt #</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Student</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-mono font-semibold text-[#0f294a]">{p.receiptNumber}</td>
                    <td className="p-3">{formatDate(p.paymentDate)}</td>
                    <td className="p-3">{p.student?.firstName} {p.student?.lastName} ({p.student?.schoolClass?.name})</td>
                    <td className="p-3">{p.paymentMode}</td>
                    <td className={`p-3 font-bold ${p.isRefund ? 'text-rose-600' : 'text-emerald-700'}`}>{formatCurrency(p.amount)}</td>
                    <td className="p-3 text-right space-x-2">
                      <button onClick={() => setReceiptModal(p)} className="text-sky-700 hover:underline cursor-pointer">Print</button>
                      {!p.isRefund && hasPermission('fees.approve') && (
                        <button onClick={() => handleRefund(p.id)} className="inline-flex items-center gap-1 text-rose-600 hover:underline cursor-pointer">
                          <RotateCcw className="h-3 w-3" /> Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : tab === 'DEFAULTERS' ? (
        <Card title="Pending & Overdue Fee Defaulters">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Student</th>
                  <th className="p-3">Class</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Invoice</th>
                  <th className="p-3">Balance Due</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {defaulters.map((d) => (
                  <tr key={d.id}>
                    <td className="p-3 font-semibold">{d.student?.firstName} {d.student?.lastName}</td>
                    <td className="p-3">{d.student?.schoolClass?.name}-{d.student?.section?.name}</td>
                    <td className="p-3">{d.student?.emergencyPhone}</td>
                    <td className="p-3 font-mono">{d.invoiceNumber} ({d.billingPeriod})</td>
                    <td className="p-3 font-bold text-rose-600">{formatCurrency(d.totalAmount - d.paidAmount)}</td>
                    <td className="p-3"><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-3 gap-4">
          {discounts.map((d) => (
            <Card key={d.id} title={d.name}>
              <p className="text-2xl font-bold text-[#0f294a]">{d.type === 'PERCENTAGE' ? `${d.value}%` : formatCurrency(d.value)}</p>
              <p className="text-xs text-slate-500 mt-1">{d.description}</p>
              <p className="text-xs font-medium text-sky-700 mt-3">{d._count?.studentDiscounts || 0} students enrolled</p>
            </Card>
          ))}
        </div>
      )}

      {/* Generate Dynamic Invoices Modal */}
      <Modal open={genModal} onClose={() => setGenModal(false)} title="Generate Dynamic Fee Invoices">
        <form onSubmit={handleGenerateInvoices} className="space-y-4">
          <p className="text-xs text-slate-500">
            Totals are dynamically computed from configured class Fee Structures, active Student Transport allocations, and Student Scholarships/Discounts.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Class</label>
            <select className={inputCls} value={genForm.classId} onChange={(e) => setGenForm({ ...genForm, classId: e.target.value })}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Billing Period</label>
              <input required className={inputCls} value={genForm.billingPeriod} onChange={(e) => setGenForm({ ...genForm, billingPeriod: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Plan</label>
              <select className={inputCls} value={genForm.planType} onChange={(e) => setGenForm({ ...genForm, planType: e.target.value })}>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="HALF_YEARLY">Half-Yearly</option>
                <option value="ANNUAL">Annual</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
            <input type="date" required className={inputCls} value={genForm.dueDate} onChange={(e) => setGenForm({ ...genForm, dueDate: e.target.value })} />
          </div>
          <button type="submit" className={btnPrimary}>Generate Invoices</button>
        </form>
      </Modal>

      {/* Add Fee Structure Modal */}
      <Modal open={structModal} onClose={() => setStructModal(false)} title="Add Fee Structure">
        <form onSubmit={handleCreateStructure} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Class</label>
            <select className={inputCls} value={structForm.classId} onChange={(e) => setStructForm({ ...structForm, classId: e.target.value })}>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Fee Name</label>
            <input required className={inputCls} value={structForm.name} onChange={(e) => setStructForm({ ...structForm, name: e.target.value })} placeholder="e.g. Robotics Lab Fee" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select className={inputCls} value={structForm.category} onChange={(e) => setStructForm({ ...structForm, category: e.target.value })}>
                {['TUITION', 'ADMISSION', 'EXAMINATION', 'TRANSPORT', 'LIBRARY', 'MISCELLANEOUS'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Frequency</label>
              <select className={inputCls} value={structForm.frequency} onChange={(e) => setStructForm({ ...structForm, frequency: e.target.value })}>
                {['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL', 'ONE_TIME'].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (INR)</label>
              <input type="number" required className={inputCls} value={structForm.amount} onChange={(e) => setStructForm({ ...structForm, amount: Number(e.target.value) })} />
            </div>
          </div>
          <button type="submit" className={btnPrimary}>Save Structure</button>
        </form>
      </Modal>

      {/* Collect Payment Modal */}
      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Collect Payment — ${payModal?.invoiceNumber}`}>
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="rounded-lg bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-[#0f294a]">{payModal?.student?.firstName} {payModal?.student?.lastName}</p>
            <p>Balance Due: <strong>{formatCurrency((payModal?.totalAmount || 0) - (payModal?.paidAmount || 0))}</strong></p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Amount (Partial or Full)</label>
              <input type="number" step="0.01" required className={inputCls} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Payment Mode</label>
              <select className={inputCls} value={payForm.paymentMode} onChange={(e) => setPayForm({ ...payForm, paymentMode: e.target.value })}>
                {['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Transaction / Cheque Ref</label>
            <input className={inputCls} value={payForm.transactionId} onChange={(e) => setPayForm({ ...payForm, transactionId: e.target.value })} placeholder="Optional reference" />
          </div>
          <button type="submit" className={btnPrimary}>Confirm & Issue Receipt</button>
        </form>
      </Modal>

      {/* Printable Fee Receipt Modal */}
      <Modal open={!!receiptModal} onClose={() => setReceiptModal(null)} title="Official Fee Receipt">
        {receiptModal && (
          <div className="space-y-4 text-xs">
            <div className="border-b border-slate-200 pb-3 flex justify-between items-start">
              <div>
                <h2 className="text-lg font-bold text-[#0f294a]">DEMO SCHOOL</h2>
                <p className="text-slate-500">42 Knowledge Park Avenue, HSR Layout, Bengaluru</p>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-[#0f294a]">{receiptModal.receiptNumber}</p>
                <p className="text-slate-500">{formatDate(receiptModal.paymentDate)}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-lg">
              <p><strong>Student:</strong> {receiptModal.student?.firstName} {receiptModal.student?.lastName}</p>
              <p><strong>Admission No:</strong> {receiptModal.student?.admissionNumber}</p>
              <p><strong>Invoice:</strong> {receiptModal.invoice?.invoiceNumber}</p>
              <p><strong>Payment Mode:</strong> {receiptModal.paymentMode}</p>
            </div>
            <div className="flex justify-between items-center border-t border-b py-3 text-sm font-bold text-[#0f294a]">
              <span>Amount {receiptModal.isRefund ? 'Refunded' : 'Received'}</span>
              <span>{formatCurrency(receiptModal.amount)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 no-print">
              <span className="text-slate-400">Collected by: {receiptModal.collectedBy || 'Accounts Desk'}</span>
              <button onClick={printCurrentPage} className={btnPrimary}>
                <Printer className="h-4 w-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

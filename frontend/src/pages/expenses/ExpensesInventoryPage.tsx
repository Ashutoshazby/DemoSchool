import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function ExpensesInventoryPage() {
  const { hasPermission } = useAuth();
  const [tab, setTab] = useState<'EXPENSES' | 'INVENTORY'>('EXPENSES');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [expModal, setExpModal] = useState(false);
  const [stockModal, setStockModal] = useState<any>(null);
  const [expForm, setExpForm] = useState({ title: '', category: 'MAINTENANCE', amount: 0, vendorId: '', description: '' });
  const [stockForm, setStockForm] = useState({ type: 'IN', quantity: 10, notes: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/expenses');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/expenses', expForm);
    setExpModal(false);
    load();
  };

  const handleApprove = async (id: string, status: string) => {
    await api.patch(`/expenses/${id}/approve`, { status });
    load();
  };

  const handleStock = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post(`/expenses/inventory/${stockModal.id}/stock`, stockForm);
    setStockModal(null);
    load();
  };

  if (loading || !data) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses, Vendors & Inventory"
        subtitle="Operational expenditures, approval workflows, supplies stock in/out & low-stock alerts"
        actions={
          hasPermission('expenses.create') && (
            <button onClick={() => setExpModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Record Expense
            </button>
          )
        }
      />

      {data.lowStockAlerts?.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="font-bold">Low Stock Alerts ({data.lowStockAlerts.length} items)</p>
            <p>{data.lowStockAlerts.map((i: any) => `${i.name} (${i.quantity} ${i.unit} left)`).join(' • ')}</p>
          </div>
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button onClick={() => setTab('EXPENSES')} className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${tab === 'EXPENSES' ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Expenses ({data.expenses.length})
        </button>
        <button onClick={() => setTab('INVENTORY')} className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${tab === 'INVENTORY' ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Inventory & Stock ({data.inventory.length})
        </button>
      </div>

      {tab === 'EXPENSES' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Expense Title</th>
                  <th className="p-3">Category & Vendor</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Approval</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.expenses.map((e: any) => (
                  <tr key={e.id}>
                    <td className="p-3">{formatDate(e.expenseDate)}</td>
                    <td className="p-3 font-semibold text-[#0f294a]">{e.title}</td>
                    <td className="p-3">{e.category} • {e.vendor?.name || 'Direct'}</td>
                    <td className="p-3 font-bold">{formatCurrency(e.amount)}</td>
                    <td className="p-3"><StatusBadge status={e.status} /></td>
                    <td className="p-3 text-right space-x-1.5">
                      {e.status === 'PENDING' && hasPermission('expenses.approve') && (
                        <button onClick={() => handleApprove(e.id, 'PAID')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-white cursor-pointer">
                          <Check className="h-3 w-3" /> Approve & Pay
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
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
                  <th className="p-3">SKU</th>
                  <th className="p-3">Item Name</th>
                  <th className="p-3">Category & Location</th>
                  <th className="p-3">In Stock</th>
                  <th className="p-3">Min Stock</th>
                  <th className="p-3 text-right">Stock Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.inventory.map((it: any) => (
                  <tr key={it.id}>
                    <td className="p-3 font-mono">{it.sku}</td>
                    <td className="p-3 font-semibold text-[#0f294a]">{it.name}</td>
                    <td className="p-3">{it.category} • {it.location}</td>
                    <td className={`p-3 font-bold ${it.quantity <= it.minStock ? 'text-rose-600' : 'text-emerald-700'}`}>
                      {it.quantity} {it.unit}
                    </td>
                    <td className="p-3">{it.minStock} {it.unit}</td>
                    <td className="p-3 text-right">
                      {hasPermission('expenses.edit') && (
                        <button onClick={() => setStockModal(it)} className={btnSecondary}>Stock In / Out</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={expModal} onClose={() => setExpModal(false)} title="Record School Expense">
        <form onSubmit={handleAddExpense} className="space-y-3">
          <input required className={inputCls} placeholder="Expense Title" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
              {['ELECTRICITY', 'MAINTENANCE', 'STATIONERY', 'INFRASTRUCTURE', 'UTILITIES', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="number" required className={inputCls} placeholder="Amount" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} />
          </div>
          <select className={inputCls} value={expForm.vendorId} onChange={(e) => setExpForm({ ...expForm, vendorId: e.target.value })}>
            <option value="">Select Vendor (Optional)</option>
            {data.vendors.map((v: any) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <button type="submit" className={btnPrimary}>Submit Expense</button>
        </form>
      </Modal>

      <Modal open={!!stockModal} onClose={() => setStockModal(null)} title={`Update Stock — ${stockModal?.name}`}>
        <form onSubmit={handleStock} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={stockForm.type} onChange={(e) => setStockForm({ ...stockForm, type: e.target.value })}>
              <option value="IN">Stock IN (+)</option>
              <option value="OUT">Stock OUT (-)</option>
            </select>
            <input type="number" required min={1} className={inputCls} value={stockForm.quantity} onChange={(e) => setStockForm({ ...stockForm, quantity: Number(e.target.value) })} />
          </div>
          <input className={inputCls} placeholder="Notes / Reference" value={stockForm.notes} onChange={(e) => setStockForm({ ...stockForm, notes: e.target.value })} />
          <button type="submit" className={btnPrimary}>Update Inventory</button>
        </form>
      </Modal>
    </div>
  );
}

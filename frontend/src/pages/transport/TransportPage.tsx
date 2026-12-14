import React, { useEffect, useState } from 'react';
import { Bus, Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, inputCls } from '../../components/ui';

export function TransportPage() {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [allocModal, setAllocModal] = useState(false);
  const [allocForm, setAllocForm] = useState({ studentId: '', routeId: '', stopName: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [ov, stu] = await Promise.all([api.get('/transport/overview'), api.get('/students?limit=50')]);
      setData(ov);
      setStudents(stu.students || []);
      if (ov.routes?.length && !allocForm.routeId) {
        const r0 = ov.routes[0];
        let firstStop = r0.startPoint;
        try {
          const parsed = JSON.parse(r0.stopsJson || '[]');
          if (parsed[0]?.name) firstStop = parsed[0].name;
        } catch {}
        setAllocForm({ studentId: stu.students?.[0]?.id || '', routeId: r0.id, stopName: firstStop });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/transport/allocations', allocForm);
    setAllocModal(false);
    load();
  };

  if (loading || !data) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transport & Fleet Management"
        subtitle="School buses, verified drivers, route stops, capacity tracking & student transport fees"
        actions={
          hasPermission('transport.create') && (
            <button onClick={() => setAllocModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Allocate Student to Route
            </button>
          )
        }
      />

      <div className="grid md:grid-cols-2 gap-4">
        {data.routes.map((r: any) => {
          let stops: any[] = [];
          try { stops = JSON.parse(r.stopsJson || '[]'); } catch {}
          const cap = r.vehicle?.capacity || 40;
          const filled = r._count?.allocations || 0;
          return (
            <Card key={r.id} title={`${r.routeCode} • ${r.routeName}`} subtitle={`Bus: ${r.vehicle?.registrationNumber} (${r.vehicle?.model})`}>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center">
                  <span>Driver: <strong>{r.vehicle?.driver?.name}</strong> ({r.vehicle?.driver?.phone})</span>
                  <span className="font-bold text-[#0f294a]">{formatCurrency(r.monthlyFee)}/month</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div className="bg-sky-600 h-2 rounded-full" style={{ width: `${Math.min(100, (filled / cap) * 100)}%` }} />
                </div>
                <p className="text-slate-500">Occupancy: <strong>{filled}</strong> / {cap} seats</p>
                <div className="flex flex-wrap gap-1.5">
                  {stops.map((s: any, idx: number) => (
                    <span key={idx} className="rounded bg-sky-50 border border-sky-100 px-2 py-0.5 text-[11px] text-sky-900">
                      {s.name} ({s.pickupTime})
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card title={`Student Transport Allocations (${data.allocations.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-slate-50 uppercase text-slate-500">
              <tr>
                <th className="p-3">Student</th>
                <th className="p-3">Class</th>
                <th className="p-3">Route & Vehicle</th>
                <th className="p-3">Pickup Stop</th>
                <th className="p-3">Monthly Fee</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.allocations.map((a: any) => (
                <tr key={a.id}>
                  <td className="p-3 font-semibold">{a.student?.firstName} {a.student?.lastName}</td>
                  <td className="p-3">{a.student?.schoolClass?.name}-{a.student?.section?.name}</td>
                  <td className="p-3">{a.route?.routeName} ({a.route?.vehicle?.registrationNumber})</td>
                  <td className="p-3">{a.stopName}</td>
                  <td className="p-3 font-bold">{formatCurrency(a.monthlyFee)}</td>
                  <td className="p-3"><StatusBadge status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={allocModal} onClose={() => setAllocModal(false)} title="Allocate Student to Bus Route">
        <form onSubmit={handleAllocate} className="space-y-3">
          <select className={inputCls} value={allocForm.studentId} onChange={(e) => setAllocForm({ ...allocForm, studentId: e.target.value })}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.admissionNumber})</option>)}
          </select>
          <select className={inputCls} value={allocForm.routeId} onChange={(e) => setAllocForm({ ...allocForm, routeId: e.target.value })}>
            {data.routes.map((r: any) => <option key={r.id} value={r.id}>{r.routeName} ({formatCurrency(r.monthlyFee)}/mo)</option>)}
          </select>
          <input required className={inputCls} placeholder="Pickup Stop Name" value={allocForm.stopName} onChange={(e) => setAllocForm({ ...allocForm, stopName: e.target.value })} />
          <button type="submit" className={btnPrimary}><Bus className="h-4 w-4" /> Save Allocation</button>
        </form>
      </Modal>
    </div>
  );
}

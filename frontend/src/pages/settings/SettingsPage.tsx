import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, Plus, Save, Shield } from 'lucide-react';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function SettingsPage() {
  const [tab, setTab] = useState<'SCHOOL' | 'USERS' | 'ROLES' | 'CMS' | 'AUDIT'>('SCHOOL');
  const [school, setSchool] = useState<any>(null);
  const [usersData, setUsersData] = useState<any>({ users: [], roles: [], permissions: [] });
  const [cmsSections, setCmsSections] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const [userModal, setUserModal] = useState(false);
  const [newUser, setNewUser] = useState({ fullName: '', email: '', username: '', roleId: '', password: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [sc, us, cms, aud] = await Promise.all([
        api.get('/settings/school'),
        api.get('/settings/users'),
        api.get('/settings/public-cms'),
        api.get('/settings/audit-logs'),
      ]);
      setSchool(sc.school);
      setUsersData(us);
      if (us.roles?.length && !newUser.roleId) setNewUser((p) => ({ ...p, roleId: us.roles[0].id }));
      setCmsSections(cms.sections || []);
      setAuditLogs(aud.logs || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.put('/settings/school', school);
    setMsg('School settings & configuration saved!');
  };

  const handleToggleUser = async (id: string) => {
    await api.patch(`/settings/users/${id}/toggle-active`);
    load();
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/settings/users', newUser);
    setUserModal(false);
    load();
  };

  const handleSaveCms = async (sec: any) => {
    await api.put(`/settings/public-cms/${sec.section}`, { title: sec.title, subtitle: sec.subtitle, body: sec.body });
    setMsg(`Updated public website section: ${sec.section}`);
  };

  const handleBackup = async () => {
    const snap = await api.get('/settings/backup');
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demoschool-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading || !school) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings, RBAC, Public CMS & Audit Logs"
        subtitle="Configure school profile, manage user accounts & permissions, edit public website & export backups"
        actions={
          <button onClick={handleBackup} className={btnSecondary}>
            <Download className="h-4 w-4" /> Download Backup Snapshot
          </button>
        }
      />

      {msg && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'SCHOOL', label: 'School Profile & Rules' },
          { key: 'USERS', label: `Users (${usersData.users.length})` },
          { key: 'ROLES', label: `Roles & Permissions (${usersData.roles.length})` },
          { key: 'CMS', label: 'Public Website CMS' },
          { key: 'AUDIT', label: 'Audit Logs' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === t.key ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'SCHOOL' && (
        <Card title="School Configuration">
          <form onSubmit={handleSaveSchool} className="space-y-4 text-xs">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">School Name</label>
                <input className={inputCls} value={school.name} onChange={(e) => setSchool({ ...school, name: e.target.value })} />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Principal Name</label>
                <input className={inputCls} value={school.principalName} onChange={(e) => setSchool({ ...school, principalName: e.target.value })} />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Phone</label>
                <input className={inputCls} value={school.phone} onChange={(e) => setSchool({ ...school, phone: e.target.value })} />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email</label>
                <input className={inputCls} value={school.email} onChange={(e) => setSchool({ ...school, email: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Address</label>
                <input className={inputCls} value={school.address} onChange={(e) => setSchool({ ...school, address: e.target.value })} />
              </div>
            </div>
            <button type="submit" className={btnPrimary}><Save className="h-4 w-4" /> Save Configuration</button>
          </form>
        </Card>
      )}

      {tab === 'USERS' && (
        <Card
          title="System Users & Access Control"
          actions={
            <button onClick={() => setUserModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Create User
            </button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">User</th>
                  <th className="p-3">Email / Username</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Last Login</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersData.users.map((u: any) => (
                  <tr key={u.id}>
                    <td className="p-3 font-semibold">{u.fullName}</td>
                    <td className="p-3">{u.email} ({u.username})</td>
                    <td className="p-3 font-medium text-[#0f294a]">{u.role?.displayName}</td>
                    <td className="p-3">{u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}</td>
                    <td className="p-3"><StatusBadge status={u.isActive ? 'ACTIVE' : 'WITHDRAWN'} /></td>
                    <td className="p-3 text-right">
                      <button onClick={() => handleToggleUser(u.id)} className={btnSecondary}>
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'ROLES' && (
        <div className="grid sm:grid-cols-2 gap-4">
          {usersData.roles.map((r: any) => (
            <Card key={r.id} title={r.displayName} subtitle={`${r._count?.users || 0} users assigned • ${r.permissions?.length || 0} permissions`}>
              <div className="flex flex-wrap gap-1">
                {(r.permissions || []).slice(0, 12).map((rp: any) => (
                  <span key={rp.permissionId} className="rounded bg-sky-50 border border-sky-100 px-2 py-0.5 text-[10px] font-medium text-sky-900">
                    {rp.permission?.code}
                  </span>
                ))}
                {(r.permissions?.length || 0) > 12 && (
                  <span className="text-[10px] text-slate-400">+{r.permissions.length - 12} more</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'CMS' && (
        <div className="space-y-4">
          {cmsSections.map((sec, idx) => (
            <Card
              key={sec.id}
              title={`Section: ${sec.section}`}
              actions={
                <button onClick={() => handleSaveCms(sec)} className={btnPrimary}>
                  <Save className="h-3.5 w-3.5" /> Save Section
                </button>
              }
            >
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <input
                  className={inputCls}
                  value={sec.title}
                  onChange={(e) => setCmsSections((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                />
                <input
                  className={inputCls}
                  value={sec.subtitle || ''}
                  onChange={(e) => setCmsSections((prev) => prev.map((x, i) => (i === idx ? { ...x, subtitle: e.target.value } : x)))}
                />
                <textarea
                  rows={3}
                  className={`${inputCls} sm:col-span-2 font-mono`}
                  value={sec.body}
                  onChange={(e) => setCmsSections((prev) => prev.map((x, i) => (i === idx ? { ...x, body: e.target.value } : x)))}
                />
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'AUDIT' && (
        <Card title="System Security & Audit Logs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">User</th>
                  <th className="p-3">Module</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="p-3 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="p-3">{l.user?.fullName || 'Public / System'}</td>
                    <td className="p-3 font-mono">{l.module}</td>
                    <td className="p-3"><StatusBadge status={l.action} /></td>
                    <td className="p-3">{l.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal open={userModal} onClose={() => setUserModal(false)} title="Create ERP User">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <input required className={inputCls} placeholder="Full Name" value={newUser.fullName} onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })} />
          <input type="email" required className={inputCls} placeholder="Email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
          <input required className={inputCls} placeholder="Username" value={newUser.username} onChange={(e) => setNewUser({ ...newUser, username: e.target.value })} />
          <select className={inputCls} value={newUser.roleId} onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })}>
            {usersData.roles.map((r: any) => <option key={r.id} value={r.id}>{r.displayName}</option>)}
          </select>
          <input type="password" required className={inputCls} placeholder="Initial Password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} />
          <button type="submit" className={btnPrimary}><Shield className="h-4 w-4" /> Create User</button>
        </form>
      </Modal>
    </div>
  );
}

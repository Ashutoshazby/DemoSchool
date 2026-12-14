import React, { useEffect, useState } from 'react';
import { Bell, Pin, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, inputCls } from '../../components/ui';

export function NoticesPage() {
  const { hasPermission } = useAuth();
  const [notices, setNotices] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: 'GENERAL',
    targetAudience: 'ALL',
    classId: '',
    status: 'PUBLISHED',
    isPinned: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [nRes, acad] = await Promise.all([api.get('/notices'), api.get('/academics/overview')]);
      setNotices(nRes.notices || []);
      setClasses(acad.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/notices', form);
    setModal(false);
    setForm({ title: '', content: '', category: 'GENERAL', targetAudience: 'ALL', classId: '', status: 'PUBLISHED', isPinned: false });
    load();
  };

  const handleDelete = async (id: string) => {
    await api.del(`/notices/${id}`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notice & Communication Board"
        subtitle="School-wide, class-wise & role-targeted announcements with draft/publish workflow"
        actions={
          hasPermission('notices.create') && (
            <button onClick={() => setModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Publish Notice
            </button>
          )
        }
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {notices.map((n) => (
            <Card key={n.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800">{n.category}</span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                    {n.targetAudience} {n.schoolClass ? `(${n.schoolClass.name})` : ''}
                  </span>
                  {n.isPinned && <Pin className="h-3.5 w-3.5 text-amber-600" />}
                </div>
                <StatusBadge status={n.status} />
              </div>
              <h3 className="mt-3 text-base font-bold text-[#0f294a]">{n.title}</h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{n.content}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                <span>Published {formatDate(n.publishDate)} • By {n.createdBy?.fullName || 'Administration'}</span>
                {hasPermission('notices.delete') && (
                  <button onClick={() => handleDelete(n.id)} className="text-rose-600 hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Create Notice / Announcement">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notice Title *</label>
            <input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {['GENERAL', 'ACADEMIC', 'EXAM', 'FEE', 'EVENT', 'HOLIDAY', 'HOMEWORK'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Audience</label>
              <select className={inputCls} value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}>
                {['ALL', 'STUDENTS', 'PARENTS', 'TEACHERS', 'STAFF', 'CLASS'].map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>
          {form.targetAudience === 'CLASS' && (
            <select className={inputCls} value={form.classId} onChange={(e) => setForm({ ...form, classId: e.target.value })}>
              <option value="">Select Class</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notice Content *</label>
            <textarea rows={4} required className={inputCls} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input type="checkbox" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
              Pin to top of notice board
            </label>
            <select className={`${inputCls} max-w-[140px]`} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="PUBLISHED">Publish Now</option>
              <option value="DRAFT">Save Draft</option>
            </select>
          </div>
          <button type="submit" className={btnPrimary}><Bell className="h-4 w-4" /> Save Notice</button>
        </form>
      </Modal>
    </div>
  );
}

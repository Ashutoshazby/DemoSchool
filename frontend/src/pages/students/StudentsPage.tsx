import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Eye, Plus, Search, UserCheck, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function StudentsPage() {
  const { hasPermission } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [classId, setClassId] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [addModal, setAddModal] = useState(false);
  const [promoteModal, setPromoteModal] = useState(false);

  const [newStu, setNewStu] = useState({
    firstName: '',
    lastName: '',
    gender: 'Male',
    dateOfBirth: '2014-05-10',
    bloodGroup: 'O+',
    email: '',
    phone: '',
    address: 'HSR Layout, Bengaluru',
    emergencyName: '',
    emergencyPhone: '',
    classId: '',
    sectionId: '',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    createLoginAccount: true,
  });

  const [promoteTarget, setPromoteTarget] = useState({ targetClassId: '', targetSectionId: '' });

  const loadClasses = async () => {
    const res = await api.get('/academics/overview');
    setClasses(res.classes || []);
    if (res.classes?.length && !newStu.classId) {
      const firstC = res.classes[0];
      setNewStu((prev) => ({ ...prev, classId: firstC.id, sectionId: firstC.sections?.[0]?.id || '' }));
    }
  };

  const loadStudents = async (p = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(p), limit: '25' });
      if (search) params.set('search', search);
      if (classId) params.set('classId', classId);
      if (sectionId) params.set('sectionId', sectionId);
      if (status) params.set('status', status);

      const res = await api.get(`/students?${params.toString()}`);
      setStudents(res.students || []);
      setPagination(res.pagination || { total: 0, page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  useEffect(() => {
    loadStudents(page);
  }, [page, classId, sectionId, status]);

  const activeSections = classes.find((c) => c.id === classId)?.sections || [];
  const modalSections = classes.find((c) => c.id === newStu.classId)?.sections || [];
  const promoteSections = classes.find((c) => c.id === promoteTarget.targetClassId)?.sections || [];

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/students', newStu);
    setAddModal(false);
    loadStudents(1);
  };

  const handlePromote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    await api.post('/students/promote', {
      studentIds: selectedIds,
      targetClassId: promoteTarget.targetClassId,
      targetSectionId: promoteTarget.targetSectionId,
    });
    setPromoteModal(false);
    setSelectedIds([]);
    loadStudents(page);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management"
        subtitle={`${pagination.total} students in registry • Search, enroll, promote & manage profiles`}
        actions={
          <div className="flex flex-wrap gap-2">
            {selectedIds.length > 0 && hasPermission('students.edit') && (
              <button onClick={() => setPromoteModal(true)} className={btnSecondary}>
                <ArrowUpRight className="h-4 w-4" /> Promote Selected ({selectedIds.length})
              </button>
            )}
            {hasPermission('students.create') && (
              <button onClick={() => setAddModal(true)} className={btnPrimary}>
                <Plus className="h-4 w-4" /> Add Student
              </button>
            )}
          </div>
        }
      />

      {/* Search & Filters */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2 flex gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                className={`${inputCls} pl-9`}
                placeholder="Search name, Admission No, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadStudents(1)}
              />
            </div>
            <button onClick={() => loadStudents(1)} className={btnPrimary}>
              Search
            </button>
          </div>
          <select
            className={inputCls}
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setSectionId('');
              setPage(1);
            }}
          >
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className={inputCls}
            value={sectionId}
            onChange={(e) => {
              setSectionId(e.target.value);
              setPage(1);
            }}
            disabled={!classId}
          >
            <option value="">All Sections</option>
            {activeSections.map((s: any) => (
              <option key={s.id} value={s.id}>Section {s.name}</option>
            ))}
          </select>
          <select
            className={inputCls}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PROMOTED">Promoted</option>
            <option value="TRANSFERRED">Transferred</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>
      </Card>

      {/* Students Table */}
      <Card>
        {loading ? (
          <LoadingSpinner />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3 w-8">
                    <input
                      type="checkbox"
                      checked={students.length > 0 && selectedIds.length === students.length}
                      onChange={(e) => setSelectedIds(e.target.checked ? students.map((s) => s.id) : [])}
                    />
                  </th>
                  <th className="p-3">Admission / ID</th>
                  <th className="p-3">Student Name</th>
                  <th className="p-3">Class & Section</th>
                  <th className="p-3">Parent / Guardian</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => {
                  const primaryParent = s.parents?.[0]?.parent;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.id)}
                          onChange={() => toggleSelect(s.id)}
                        />
                      </td>
                      <td className="p-3">
                        <p className="font-mono text-xs font-semibold text-[#0f294a]">{s.admissionNumber}</p>
                        <p className="font-mono text-[11px] text-slate-400">{s.studentIdCode}</p>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-[#0f294a]">
                            {s.firstName[0]}{s.lastName[0]}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{s.firstName} {s.lastName}</p>
                            <p className="text-xs text-slate-500">{s.gender} • Roll #{s.rollNumber || '-'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className="font-medium text-slate-800">{s.schoolClass?.name}</span>
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                          Sec {s.section?.name}
                        </span>
                      </td>
                      <td className="p-3">
                        <p className="text-xs font-medium text-slate-800">{primaryParent?.fullName || s.emergencyName}</p>
                        <p className="text-[11px] text-slate-500">{primaryParent?.phone || s.emergencyPhone}</p>
                      </td>
                      <td className="p-3">
                        <StatusBadge status={s.status} />
                      </td>
                      <td className="p-3 text-right">
                        <Link
                          to={`/erp/students/${s.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0f294a] hover:bg-sky-50"
                        >
                          <Eye className="h-3.5 w-3.5" /> Profile
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
              <span>
                Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className={btnSecondary}
                >
                  Previous
                </button>
                <button
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className={btnSecondary}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* Add Student Modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Enroll New Student" maxWidth="max-w-2xl">
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">First Name *</label>
              <input required className={inputCls} value={newStu.firstName} onChange={(e) => setNewStu({ ...newStu, firstName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last Name *</label>
              <input required className={inputCls} value={newStu.lastName} onChange={(e) => setNewStu({ ...newStu, lastName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <select className={inputCls} value={newStu.gender} onChange={(e) => setNewStu({ ...newStu, gender: e.target.value })}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date of Birth *</label>
              <input type="date" required className={inputCls} value={newStu.dateOfBirth} onChange={(e) => setNewStu({ ...newStu, dateOfBirth: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Class *</label>
              <select
                className={inputCls}
                value={newStu.classId}
                onChange={(e) => {
                  const cid = e.target.value;
                  const secs = classes.find((c) => c.id === cid)?.sections || [];
                  setNewStu({ ...newStu, classId: cid, sectionId: secs[0]?.id || '' });
                }}
              >
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Section *</label>
              <select className={inputCls} value={newStu.sectionId} onChange={(e) => setNewStu({ ...newStu, sectionId: e.target.value })}>
                {modalSections.map((s: any) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Parent / Guardian Name *</label>
              <input required className={inputCls} value={newStu.parentName} onChange={(e) => setNewStu({ ...newStu, parentName: e.target.value, emergencyName: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Parent Phone *</label>
              <input required className={inputCls} value={newStu.parentPhone} onChange={(e) => setNewStu({ ...newStu, parentPhone: e.target.value, emergencyPhone: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Student Email (Optional Login)</label>
              <input type="email" className={inputCls} value={newStu.email} onChange={(e) => setNewStu({ ...newStu, email: e.target.value })} />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Blood Group</label>
              <input className={inputCls} value={newStu.bloodGroup} onChange={(e) => setNewStu({ ...newStu, bloodGroup: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Address *</label>
            <input required className={inputCls} value={newStu.address} onChange={(e) => setNewStu({ ...newStu, address: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddModal(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" className={btnPrimary}>Enroll Student</button>
          </div>
        </form>
      </Modal>

      {/* Promote Modal */}
      <Modal open={promoteModal} onClose={() => setPromoteModal(false)} title={`Promote ${selectedIds.length} Selected Students`}>
        <form onSubmit={handlePromote} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Class</label>
            <select
              required
              className={inputCls}
              value={promoteTarget.targetClassId}
              onChange={(e) => {
                const cid = e.target.value;
                const secs = classes.find((c) => c.id === cid)?.sections || [];
                setPromoteTarget({ targetClassId: cid, targetSectionId: secs[0]?.id || '' });
              }}
            >
              <option value="">Select Class</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Section</label>
            <select
              required
              className={inputCls}
              value={promoteTarget.targetSectionId}
              onChange={(e) => setPromoteTarget({ ...promoteTarget, targetSectionId: e.target.value })}
            >
              <option value="">Select Section</option>
              {promoteSections.map((s: any) => <option key={s.id} value={s.id}>Section {s.name}</option>)}
            </select>
          </div>
          <button type="submit" className={btnPrimary}>Confirm Promotion</button>
        </form>
      </Modal>
    </div>
  );
}

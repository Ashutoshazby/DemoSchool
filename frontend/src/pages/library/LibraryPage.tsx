import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, RotateCcw } from 'lucide-react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Card, LoadingSpinner, Modal, PageHeader, StatusBadge, btnPrimary, btnSecondary, inputCls } from '../../components/ui';

export function LibraryPage() {
  const { hasPermission } = useAuth();
  const [books, setBooks] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [tab, setTab] = useState<'BOOKS' | 'TRANSACTIONS'>('BOOKS');
  const [loading, setLoading] = useState(true);

  const [bookModal, setBookModal] = useState(false);
  const [issueModal, setIssueModal] = useState<any>(null);
  const [bookForm, setBookForm] = useState({ isbn: '', title: '', author: '', publisher: '', category: 'Science', totalCopies: 5, shelfLocation: 'A-10', price: 350 });
  const [issueForm, setIssueForm] = useState({ borrowerType: 'STUDENT', studentId: '', dueDate: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [bRes, tRes, sRes] = await Promise.all([
        api.get('/library/books'),
        api.get('/library/transactions'),
        api.get('/students?limit=50'),
      ]);
      setBooks(bRes.books || []);
      setTransactions(tRes.transactions || []);
      setStudents(sRes.students || []);
      if (sRes.students?.length && !issueForm.studentId) {
        setIssueForm((p) => ({ ...p, studentId: sRes.students[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/library/books', bookForm);
    setBookModal(false);
    load();
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/library/issue', { bookId: issueModal.id, ...issueForm });
    setIssueModal(null);
    load();
  };

  const handleReturn = async (txId: string) => {
    await api.post(`/library/transactions/${txId}/return`, {});
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library Management"
        subtitle="Book catalog, ISBN inventory, issue/return tracking & overdue fines"
        actions={
          hasPermission('library.create') && (
            <button onClick={() => setBookModal(true)} className={btnPrimary}>
              <Plus className="h-4 w-4" /> Add Book
            </button>
          )
        }
      />

      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button onClick={() => setTab('BOOKS')} className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${tab === 'BOOKS' ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Book Catalog ({books.length})
        </button>
        <button onClick={() => setTab('TRANSACTIONS')} className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${tab === 'TRANSACTIONS' ? 'bg-[#0f294a] text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          Borrowing & Returns ({transactions.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tab === 'BOOKS' ? (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-slate-50 uppercase text-slate-500">
                <tr>
                  <th className="p-3">ISBN</th>
                  <th className="p-3">Title & Author</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Shelf</th>
                  <th className="p-3">Available / Total</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-mono text-slate-500">{b.isbn}</td>
                    <td className="p-3">
                      <p className="font-semibold text-[#0f294a]">{b.title}</p>
                      <p className="text-slate-500">{b.author} • {b.publisher}</p>
                    </td>
                    <td className="p-3">{b.category}</td>
                    <td className="p-3">{b.shelfLocation || '—'}</td>
                    <td className="p-3 font-bold">{b.availableCopies} / {b.totalCopies}</td>
                    <td className="p-3 text-right">
                      {b.availableCopies > 0 && hasPermission('library.create') && (
                        <button onClick={() => setIssueModal(b)} className={btnSecondary}>
                          <BookOpen className="h-3.5 w-3.5" /> Issue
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
                  <th className="p-3">Book</th>
                  <th className="p-3">Borrower</th>
                  <th className="p-3">Issued / Due</th>
                  <th className="p-3">Fine</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Return</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => {
                  const person = t.student || t.teacher;
                  return (
                    <tr key={t.id}>
                      <td className="p-3 font-semibold text-[#0f294a]">{t.book?.title}</td>
                      <td className="p-3">{person?.firstName} {person?.lastName} ({t.borrowerType})</td>
                      <td className="p-3">{formatDate(t.issueDate)} → {formatDate(t.dueDate)}</td>
                      <td className="p-3 text-rose-600 font-semibold">{formatCurrency(t.fineAmount)}</td>
                      <td className="p-3"><StatusBadge status={t.status} /></td>
                      <td className="p-3 text-right">
                        {t.status !== 'RETURNED' && hasPermission('library.edit') && (
                          <button onClick={() => handleReturn(t.id)} className={btnSecondary}>
                            <RotateCcw className="h-3.5 w-3.5" /> Return Book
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
      )}

      <Modal open={bookModal} onClose={() => setBookModal(false)} title="Add Book to Catalog">
        <form onSubmit={handleAddBook} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required className={inputCls} placeholder="ISBN" value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} />
            <input required className={inputCls} placeholder="Category" value={bookForm.category} onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })} />
          </div>
          <input required className={inputCls} placeholder="Book Title" value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input required className={inputCls} placeholder="Author" value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} />
            <input required className={inputCls} placeholder="Publisher" value={bookForm.publisher} onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })} />
            <input type="number" required className={inputCls} placeholder="Copies" value={bookForm.totalCopies} onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })} />
            <input className={inputCls} placeholder="Shelf Location" value={bookForm.shelfLocation} onChange={(e) => setBookForm({ ...bookForm, shelfLocation: e.target.value })} />
          </div>
          <button type="submit" className={btnPrimary}>Add Book</button>
        </form>
      </Modal>

      <Modal open={!!issueModal} onClose={() => setIssueModal(null)} title={`Issue Book: ${issueModal?.title}`}>
        <form onSubmit={handleIssue} className="space-y-3">
          <select className={inputCls} value={issueForm.studentId} onChange={(e) => setIssueForm({ ...issueForm, studentId: e.target.value })}>
            {students.map((s) => <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.admissionNumber})</option>)}
          </select>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
            <input type="date" required className={inputCls} value={issueForm.dueDate} onChange={(e) => setIssueForm({ ...issueForm, dueDate: e.target.value })} />
          </div>
          <button type="submit" className={btnPrimary}>Confirm Issue</button>
        </form>
      </Modal>
    </div>
  );
}

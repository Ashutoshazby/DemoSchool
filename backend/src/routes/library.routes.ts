import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/books', authenticate, requirePermission('library.view'), async (req, res, next) => {
  try {
    const { search, category } = req.query as Record<string, string>;
    const where: any = {};
    if (category) where.category = category;
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [{ title: { contains: q } }, { author: { contains: q } }, { isbn: { contains: q } }];
    }
    const books = await prisma.libraryBook.findMany({ where, orderBy: { title: 'asc' } });
    res.json({ books });
  } catch (err) {
    next(err);
  }
});

router.post('/books', authenticate, requirePermission('library.create'), async (req, res, next) => {
  try {
    const copies = Number(req.body.totalCopies || 1);
    const book = await prisma.libraryBook.create({
      data: {
        isbn: req.body.isbn,
        title: req.body.title,
        author: req.body.author,
        publisher: req.body.publisher,
        category: req.body.category,
        edition: req.body.edition,
        shelfLocation: req.body.shelfLocation,
        totalCopies: copies,
        availableCopies: copies,
        price: Number(req.body.price || 0),
      },
    });
    res.status(201).json({ book });
  } catch (err) {
    next(err);
  }
});

router.get('/transactions', authenticate, requirePermission('library.view'), async (_req, res, next) => {
  try {
    const transactions = await prisma.bookTransaction.findMany({
      orderBy: { issueDate: 'desc' },
      include: {
        book: { select: { title: true, isbn: true, author: true } },
        student: { select: { firstName: true, lastName: true, admissionNumber: true } },
        teacher: { select: { firstName: true, lastName: true, employeeId: true } },
      },
    });
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
});

router.post('/issue', authenticate, requirePermission('library.create'), async (req, res, next) => {
  try {
    const { bookId, borrowerType, studentId, teacherId, dueDate } = req.body;
    const book = await prisma.libraryBook.findUnique({ where: { id: bookId } });
    if (!book || book.availableCopies < 1) {
      return res.status(400).json({ error: 'Book is currently out of stock' });
    }

    const [tx] = await prisma.$transaction([
      prisma.bookTransaction.create({
        data: {
          bookId,
          borrowerType,
          studentId: borrowerType === 'STUDENT' ? studentId : null,
          teacherId: borrowerType === 'TEACHER' ? teacherId : null,
          dueDate: new Date(dueDate),
          status: 'ISSUED',
        },
      }),
      prisma.libraryBook.update({
        where: { id: bookId },
        data: { availableCopies: { decrement: 1 } },
      }),
    ]);

    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'LIBRARY', entityId: tx.id, details: `Issued book ${book.title}` });
    res.status(201).json({ transaction: tx });
  } catch (err) {
    next(err);
  }
});

router.post('/transactions/:id/return', authenticate, requirePermission('library.edit'), async (req, res, next) => {
  try {
    const tx = await prisma.bookTransaction.findUnique({ where: { id: req.params.id } });
    if (!tx || tx.status === 'RETURNED') return res.status(400).json({ error: 'Invalid or already returned transaction' });

    const now = new Date();
    const overdueDays = Math.max(0, Math.floor((now.getTime() - tx.dueDate.getTime()) / (1000 * 60 * 60 * 24)));
    const fineAmount = req.body.fineAmount !== undefined ? Number(req.body.fineAmount) : overdueDays * 10;

    const [updated] = await prisma.$transaction([
      prisma.bookTransaction.update({
        where: { id: tx.id },
        data: { returnDate: now, fineAmount, status: 'RETURNED', remarks: req.body.remarks },
      }),
      prisma.libraryBook.update({
        where: { id: tx.bookId },
        data: { availableCopies: { increment: 1 } },
      }),
    ]);

    res.json({ transaction: updated });
  } catch (err) {
    next(err);
  }
});

export default router;

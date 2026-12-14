import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { logAudit } from '../middleware/audit';

const router = Router();

// Fee Structures
router.get('/structures', authenticate, requirePermission('fees.view'), async (req, res, next) => {
  try {
    const classId = req.query.classId as string | undefined;
    const where: any = {};
    if (classId) where.classId = classId;

    const structures = await prisma.feeStructure.findMany({
      where,
      include: { schoolClass: { select: { id: true, name: true, numericOrder: true } }, session: { select: { name: true } } },
      orderBy: [{ schoolClass: { numericOrder: 'asc' } }, { category: 'asc' }],
    });
    res.json({ structures });
  } catch (err) {
    next(err);
  }
});

const structureSchema = z.object({
  classId: z.string().min(1),
  name: z.string().min(2),
  category: z.enum(['TUITION', 'ADMISSION', 'EXAMINATION', 'TRANSPORT', 'LIBRARY', 'MISCELLANEOUS']),
  amount: z.number().positive(),
  frequency: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL', 'ONE_TIME']),
  dueDayOfMonth: z.number().int().min(1).max(28).default(10),
  isOptional: z.boolean().default(false),
  description: z.string().optional(),
});

router.post('/structures', authenticate, requirePermission('fees.create'), validateBody(structureSchema), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active session' });

    const structure = await prisma.feeStructure.create({
      data: { ...req.body, sessionId: session.id },
      include: { schoolClass: true },
    });
    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'FEES', entityId: structure.id, details: `Created fee structure ${structure.name}` });
    res.status(201).json({ structure });
  } catch (err) {
    next(err);
  }
});

router.delete('/structures/:id', authenticate, requirePermission('fees.edit'), async (req, res, next) => {
  try {
    await prisma.feeStructure.delete({ where: { id: req.params.id } });
    res.json({ message: 'Fee structure deleted' });
  } catch (err) {
    next(err);
  }
});

// Discounts
router.get('/discounts', authenticate, requirePermission('fees.view'), async (_req, res, next) => {
  try {
    const discounts = await prisma.discount.findMany({ include: { _count: { select: { studentDiscounts: true } } } });
    res.json({ discounts });
  } catch (err) {
    next(err);
  }
});

router.post('/discounts', authenticate, requirePermission('fees.create'), async (req, res, next) => {
  try {
    const discount = await prisma.discount.create({
      data: {
        name: req.body.name,
        type: req.body.type || 'PERCENTAGE',
        value: Number(req.body.value),
        description: req.body.description,
      },
    });
    res.status(201).json({ discount });
  } catch (err) {
    next(err);
  }
});

router.post('/discounts/assign', authenticate, requirePermission('fees.edit'), async (req, res, next) => {
  try {
    const { studentId, discountId } = req.body;
    const assigned = await prisma.studentDiscount.upsert({
      where: { studentId_discountId: { studentId, discountId } },
      update: { approvedBy: req.user!.fullName },
      create: { studentId, discountId, approvedBy: req.user!.fullName },
    });
    res.status(201).json({ assigned });
  } catch (err) {
    next(err);
  }
});

// Invoices List & Dynamic Invoice Generator (strictly derived from configured FeeStructures + Transport + Discounts!)
router.get('/invoices', authenticate, requirePermission('fees.view'), async (req, res, next) => {
  try {
    const { status, classId, search, page = '1', limit = '25' } = req.query as Record<string, string>;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const where: any = {};
    if (status) where.status = status;
    if (classId) where.student = { classId };
    if (search?.trim()) {
      where.OR = [
        { invoiceNumber: { contains: search.trim() } },
        { student: { firstName: { contains: search.trim() } } },
        { student: { lastName: { contains: search.trim() } } },
        { student: { admissionNumber: { contains: search.trim() } } },
      ];
    }

    const [total, invoices] = await Promise.all([
      prisma.feeInvoice.count({ where }),
      prisma.feeInvoice.findMany({
        where,
        skip: (pageNum - 1) * take,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              admissionNumber: true,
              schoolClass: { select: { name: true } },
              section: { select: { name: true } },
            },
          },
          items: true,
          payments: true,
        },
      }),
    ]);

    res.json({ invoices, pagination: { total, page: pageNum, limit: take, totalPages: Math.ceil(total / take) } });
  } catch (err) {
    next(err);
  }
});

const generateInvoicesSchema = z.object({
  classId: z.string().min(1),
  billingPeriod: z.string().min(2),
  planType: z.enum(['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'ANNUAL']),
  dueDate: z.string().min(1),
  includeOptional: z.boolean().default(false),
  studentId: z.string().optional(),
});

router.post('/invoices/generate', authenticate, requirePermission('fees.create'), validateBody(generateInvoicesSchema), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active session' });

    const { classId, billingPeriod, planType, dueDate, includeOptional, studentId } = req.body;

    // Fetch dynamic fee structures for the class
    const structures = await prisma.feeStructure.findMany({
      where: {
        sessionId: session.id,
        classId,
        ...(includeOptional ? {} : { isOptional: false }),
      },
    });
    if (structures.length === 0) {
      return res.status(400).json({ error: 'No fee structures configured for this class. Please configure Fee Structures first.' });
    }

    const multiplierForPlan = (freq: string): number => {
      const planMonths = planType === 'MONTHLY' ? 1 : planType === 'QUARTERLY' ? 3 : planType === 'HALF_YEARLY' ? 6 : 12;
      if (freq === 'MONTHLY') return planMonths;
      if (freq === 'QUARTERLY') return Math.max(1, Math.round(planMonths / 3));
      if (freq === 'HALF_YEARLY') return Math.max(1, Math.round(planMonths / 6));
      return 1;
    };

    const students = await prisma.student.findMany({
      where: { classId, status: 'ACTIVE', ...(studentId ? { id: studentId } : {}) },
      include: {
        discounts: { include: { discount: true } },
        transportAlloc: true,
      },
    });

    let invCount = await prisma.feeInvoice.count();
    let createdCount = 0;

    for (const stu of students) {
      const items: { title: string; category: string; amount: number }[] = [];
      for (const st of structures) {
        if (st.frequency === 'ONE_TIME' && planType !== 'ANNUAL') continue;
        const amt = st.amount * multiplierForPlan(st.frequency);
        items.push({ title: `${st.name} (${planType})`, category: st.category, amount: amt });
      }
      if (stu.transportAlloc && stu.transportAlloc.status === 'ACTIVE') {
        const months = planType === 'MONTHLY' ? 1 : planType === 'QUARTERLY' ? 3 : planType === 'HALF_YEARLY' ? 6 : 12;
        items.push({
          title: `Transport Fee - ${stu.transportAlloc.stopName}`,
          category: 'TRANSPORT',
          amount: stu.transportAlloc.monthlyFee * months,
        });
      }

      const subtotal = items.reduce((s, i) => s + i.amount, 0);
      let discountAmount = 0;
      for (const sd of stu.discounts) {
        if (!sd.discount.isActive) continue;
        if (sd.discount.type === 'PERCENTAGE') {
          discountAmount += Math.round((subtotal * sd.discount.value) / 100);
        } else {
          discountAmount += sd.discount.value;
        }
      }
      discountAmount = Math.min(subtotal, discountAmount);
      const totalAmount = Math.max(0, subtotal - discountAmount);

      invCount++;
      await prisma.feeInvoice.create({
        data: {
          invoiceNumber: `INV-2026-${String(invCount).padStart(5, '0')}`,
          studentId: stu.id,
          sessionId: session.id,
          billingPeriod,
          planType,
          dueDate: new Date(dueDate),
          subtotal,
          discountAmount,
          fineAmount: 0,
          totalAmount,
          paidAmount: 0,
          status: 'PENDING',
          items: { create: items },
        },
      });
      createdCount++;
    }

    await logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      module: 'FEES',
      details: `Generated ${createdCount} dynamic ${planType} invoices for ${billingPeriod}`,
      ipAddress: req.ip,
    });

    res.status(201).json({ message: `Generated ${createdCount} invoices dynamically`, count: createdCount });
  } catch (err) {
    next(err);
  }
});

// Apply late fine to an invoice
router.post('/invoices/:id/fine', authenticate, requirePermission('fees.edit'), async (req, res, next) => {
  try {
    const fine = Number(req.body.fineAmount || 0);
    if (fine <= 0) return res.status(400).json({ error: 'Fine amount must be positive' });

    const inv = await prisma.feeInvoice.findUnique({ where: { id: req.params.id } });
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });

    const newFine = inv.fineAmount + fine;
    const newTotal = inv.subtotal - inv.discountAmount + newFine;
    const updated = await prisma.feeInvoice.update({
      where: { id: inv.id },
      data: {
        fineAmount: newFine,
        totalAmount: newTotal,
        status: inv.paidAmount >= newTotal ? 'PAID' : 'OVERDUE',
      },
    });
    res.json({ invoice: updated });
  } catch (err) {
    next(err);
  }
});

// Record Payment (supports partial payment)
const paymentSchema = z.object({
  invoiceId: z.string().min(1),
  amount: z.number().positive(),
  paymentMode: z.enum(['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'ONLINE']),
  transactionId: z.string().optional(),
  remarks: z.string().optional(),
});

router.post('/payments', authenticate, requirePermission('fees.create'), validateBody(paymentSchema), async (req, res, next) => {
  try {
    const inv = await prisma.feeInvoice.findUnique({ where: { id: req.body.invoiceId } });
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });

    const remaining = inv.totalAmount - inv.paidAmount;
    if (req.body.amount > remaining + 0.01) {
      return res.status(400).json({ error: `Payment exceeds remaining balance of ${remaining}` });
    }

    const payCount = await prisma.feePayment.count();
    const receiptNumber = `RCPT-2026-${String(payCount + 1).padStart(5, '0')}`;
    const newPaid = inv.paidAmount + req.body.amount;
    const newStatus = newPaid >= inv.totalAmount ? 'PAID' : 'PARTIAL';

    const [payment, updatedInvoice] = await prisma.$transaction([
      prisma.feePayment.create({
        data: {
          receiptNumber,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: req.body.amount,
          paymentMode: req.body.paymentMode,
          transactionId: req.body.transactionId || `TXN-${Date.now()}`,
          collectedBy: req.user!.fullName,
          remarks: req.body.remarks,
        },
        include: {
          student: { include: { schoolClass: true, section: true } },
          invoice: { include: { items: true } },
        },
      }),
      prisma.feeInvoice.update({
        where: { id: inv.id },
        data: { paidAmount: newPaid, status: newStatus },
      }),
    ]);

    await logAudit({
      userId: req.user!.id,
      action: 'PAYMENT',
      module: 'FEES',
      entityId: payment.id,
      details: `Collected ${req.body.amount} via ${req.body.paymentMode} (${receiptNumber})`,
      ipAddress: req.ip,
    });

    res.status(201).json({ payment, invoice: updatedInvoice });
  } catch (err) {
    next(err);
  }
});

// Refund Management
router.post('/payments/:id/refund', authenticate, requirePermission('fees.approve'), async (req, res, next) => {
  try {
    const orig = await prisma.feePayment.findUnique({ where: { id: req.params.id } });
    if (!orig || orig.isRefund) return res.status(404).json({ error: 'Payment not found or already refunded' });

    const refundAmount = Number(req.body.amount || orig.amount);
    const reason = req.body.reason || 'Fee refund approved';
    const inv = await prisma.feeInvoice.findUnique({ where: { id: orig.invoiceId } });
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });

    const payCount = await prisma.feePayment.count();
    const receiptNumber = `RFND-2026-${String(payCount + 1).padStart(5, '0')}`;
    const newPaid = Math.max(0, inv.paidAmount - refundAmount);

    const [refundRec] = await prisma.$transaction([
      prisma.feePayment.create({
        data: {
          receiptNumber,
          invoiceId: inv.id,
          studentId: inv.studentId,
          amount: -refundAmount,
          paymentMode: orig.paymentMode,
          isRefund: true,
          refundReason: reason,
          collectedBy: req.user!.fullName,
        },
      }),
      prisma.feeInvoice.update({
        where: { id: inv.id },
        data: { paidAmount: newPaid, status: newPaid === 0 ? 'REFUNDED' : 'PARTIAL' },
      }),
    ]);

    await logAudit({
      userId: req.user!.id,
      action: 'APPROVE',
      module: 'FEES',
      entityId: refundRec.id,
      details: `Refunded ${refundAmount} for receipt ${orig.receiptNumber}. Reason: ${reason}`,
    });

    res.status(201).json({ refund: refundRec });
  } catch (err) {
    next(err);
  }
});

// Payment History & Defaulters & Daily/Monthly Collection Summary
router.get('/payments', authenticate, requirePermission('fees.view'), async (req, res, next) => {
  try {
    const payments = await prisma.feePayment.findMany({
      orderBy: { paymentDate: 'desc' },
      take: 100,
      include: {
        student: { select: { firstName: true, lastName: true, admissionNumber: true, schoolClass: { select: { name: true } } } },
        invoice: { select: { invoiceNumber: true, billingPeriod: true, totalAmount: true } },
      },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.get('/defaulters', authenticate, requirePermission('fees.view'), async (_req, res, next) => {
  try {
    const overdue = await prisma.feeInvoice.findMany({
      where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
      include: {
        student: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            admissionNumber: true,
            phone: true,
            emergencyPhone: true,
            schoolClass: { select: { name: true } },
            section: { select: { name: true } },
          },
        },
      },
      orderBy: { dueDate: 'asc' },
      take: 150,
    });
    res.json({ defaulters: overdue });
  } catch (err) {
    next(err);
  }
});

export default router;

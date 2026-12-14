import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/', authenticate, requirePermission('expenses.view'), async (req, res, next) => {
  try {
    const { category, status } = req.query as Record<string, string>;
    const where: any = {};
    if (category) where.category = category;
    if (status) where.status = status;

    const [expenses, vendors, inventory] = await Promise.all([
      prisma.expense.findMany({ where, orderBy: { expenseDate: 'desc' }, include: { vendor: true } }),
      prisma.vendor.findMany({ orderBy: { name: 'asc' } }),
      prisma.inventoryItem.findMany({
        orderBy: { name: 'asc' },
        include: { transactions: { orderBy: { createdAt: 'desc' }, take: 5 } },
      }),
    ]);

    const lowStockAlerts = inventory.filter((item) => item.quantity <= item.minStock);
    res.json({ expenses, vendors, inventory, lowStockAlerts });
  } catch (err) {
    next(err);
  }
});

router.post('/vendors', authenticate, requirePermission('expenses.create'), async (req, res, next) => {
  try {
    const vendor = await prisma.vendor.create({ data: req.body });
    res.status(201).json({ vendor });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requirePermission('expenses.create'), async (req, res, next) => {
  try {
    const expense = await prisma.expense.create({
      data: {
        title: req.body.title,
        category: req.body.category,
        amount: Number(req.body.amount),
        expenseDate: req.body.expenseDate ? new Date(req.body.expenseDate) : new Date(),
        vendorId: req.body.vendorId || null,
        paymentMode: req.body.paymentMode || 'BANK_TRANSFER',
        description: req.body.description,
        status: 'PENDING',
        createdBy: req.user!.fullName,
      },
      include: { vendor: true },
    });
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/approve', authenticate, requirePermission('expenses.approve'), async (req, res, next) => {
  try {
    const status = req.body.status === 'REJECTED' ? 'REJECTED' : req.body.status === 'PAID' ? 'PAID' : 'APPROVED';
    const expense = await prisma.expense.update({
      where: { id: req.params.id },
      data: { status, approvedBy: req.user!.fullName },
    });
    await logAudit({ userId: req.user!.id, action: 'APPROVE', module: 'EXPENSES', entityId: expense.id, details: `Expense ${expense.title} marked ${status}` });
    res.json({ expense });
  } catch (err) {
    next(err);
  }
});

router.post('/inventory', authenticate, requirePermission('expenses.create'), async (req, res, next) => {
  try {
    const item = await prisma.inventoryItem.create({
      data: {
        sku: req.body.sku,
        name: req.body.name,
        category: req.body.category,
        unit: req.body.unit || 'pcs',
        quantity: Number(req.body.quantity || 0),
        minStock: Number(req.body.minStock || 10),
        unitPrice: Number(req.body.unitPrice || 0),
        location: req.body.location,
      },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/inventory/:id/stock', authenticate, requirePermission('expenses.edit'), async (req, res, next) => {
  try {
    const { type, quantity, reference, notes } = req.body;
    const qty = Number(quantity);
    if (qty <= 0) return res.status(400).json({ error: 'Quantity must be positive' });

    const existing = await prisma.inventoryItem.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Inventory item not found' });

    const newQty = type === 'OUT' ? existing.quantity - qty : existing.quantity + qty;
    if (newQty < 0) return res.status(400).json({ error: 'Insufficient stock' });

    const [item] = await prisma.$transaction([
      prisma.inventoryItem.update({ where: { id: existing.id }, data: { quantity: newQty } }),
      prisma.inventoryTransaction.create({
        data: {
          itemId: existing.id,
          type: type === 'OUT' ? 'OUT' : 'IN',
          quantity: qty,
          reference,
          notes,
          performedBy: req.user!.fullName,
        },
      }),
    ]);

    res.json({ item });
  } catch (err) {
    next(err);
  }
});

export default router;

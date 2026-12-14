import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/structures', authenticate, requirePermission('payroll.view'), async (_req, res, next) => {
  try {
    const structures = await prisma.salaryStructure.findMany({
      include: {
        teacher: { select: { id: true, employeeId: true, firstName: true, lastName: true, department: true, designation: true } },
        staff: { select: { id: true, employeeId: true, firstName: true, lastName: true, department: true, designation: true } },
      },
    });
    res.json({ structures });
  } catch (err) {
    next(err);
  }
});

router.post('/structures', authenticate, requirePermission('payroll.edit'), async (req, res, next) => {
  try {
    const { employeeType, teacherId, staffId, basicSalary, hraAllowance, daAllowance, transportAllow, otherAllowance, pfPercent, taxDeduction, otherDeduction, bankName, accountNumber, ifscCode } = req.body;
    const data = {
      employeeType,
      teacherId: employeeType === 'TEACHER' ? teacherId : null,
      staffId: employeeType === 'STAFF' ? staffId : null,
      basicSalary: Number(basicSalary),
      hraAllowance: Number(hraAllowance || 0),
      daAllowance: Number(daAllowance || 0),
      transportAllow: Number(transportAllow || 0),
      otherAllowance: Number(otherAllowance || 0),
      pfPercent: Number(pfPercent ?? 12),
      taxDeduction: Number(taxDeduction || 0),
      otherDeduction: Number(otherDeduction || 0),
      bankName,
      accountNumber,
      ifscCode,
    };

    const existing = await prisma.salaryStructure.findFirst({
      where: employeeType === 'TEACHER' ? { teacherId } : { staffId },
    });
    const structure = existing
      ? await prisma.salaryStructure.update({ where: { id: existing.id }, data })
      : await prisma.salaryStructure.create({ data });

    res.status(201).json({ structure });
  } catch (err) {
    next(err);
  }
});

router.get('/', authenticate, requirePermission('payroll.view'), async (req, res, next) => {
  try {
    const { month, year } = req.query as Record<string, string>;
    const where: any = {};
    if (month) where.month = Number(month);
    if (year) where.year = Number(year);

    const payrolls = await prisma.payroll.findMany({
      where,
      orderBy: [{ year: 'desc' }, { month: 'desc' }, { slipNumber: 'asc' }],
      include: {
        teacher: { select: { employeeId: true, firstName: true, lastName: true, department: true, designation: true } },
        staff: { select: { employeeId: true, firstName: true, lastName: true, department: true, designation: true } },
      },
    });
    res.json({ payrolls });
  } catch (err) {
    next(err);
  }
});

// Dynamic Monthly Payroll Generation based on configured SalaryStructure + Leave deductions + Bonus/Advance
router.post('/generate', authenticate, requirePermission('payroll.create'), async (req, res, next) => {
  try {
    const month = Number(req.body.month);
    const year = Number(req.body.year);
    const workingDays = Number(req.body.workingDays || 26);
    const bonusDefault = Number(req.body.bonus || 0);
    const advanceMap: Record<string, number> = req.body.advances || {};

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    const structures = await prisma.salaryStructure.findMany({
      include: { teacher: true, staff: true },
    });

    let count = await prisma.payroll.count();
    let generated = 0;

    for (const ss of structures) {
      const empId = ss.teacherId || ss.staffId;
      if (!empId) continue;

      // Check existing payroll for month/year
      const exists = await prisma.payroll.findFirst({
        where: {
          month,
          year,
          ...(ss.teacherId ? { teacherId: ss.teacherId } : { staffId: ss.staffId }),
        },
      });
      if (exists) continue;

      // Calculate unpaid/absent days from attendance or approved leaves in that month
      const absentDays = await prisma.attendance.count({
        where: {
          ...(ss.teacherId ? { teacherId: ss.teacherId } : { staffId: ss.staffId }),
          date: { gte: startDate, lt: endDate },
          status: 'ABSENT',
        },
      });

      const presentDays = Math.max(0, workingDays - absentDays);
      const totalAllowances = ss.hraAllowance + ss.daAllowance + ss.transportAllow + ss.otherAllowance;
      const grossSalary = ss.basicSalary + totalAllowances + bonusDefault;
      const perDaySalary = grossSalary / workingDays;
      const leaveDeduction = Math.round(absentDays * perDaySalary);
      const pfDeduction = Math.round((ss.basicSalary * ss.pfPercent) / 100);
      const advanceDeduction = Number(advanceMap[empId] || 0);
      const otherDeductions = ss.taxDeduction + ss.otherDeduction;
      const netSalary = Math.max(0, Math.round(grossSalary - pfDeduction - leaveDeduction - advanceDeduction - otherDeductions));

      count++;
      await prisma.payroll.create({
        data: {
          slipNumber: `PAY-${year}-${String(count).padStart(4, '0')}`,
          employeeType: ss.employeeType,
          teacherId: ss.teacherId,
          staffId: ss.staffId,
          month,
          year,
          workingDays,
          presentDays,
          unpaidLeaveDays: absentDays,
          basicSalary: ss.basicSalary,
          totalAllowances,
          bonus: bonusDefault,
          pfDeduction,
          leaveDeduction,
          advanceDeduction,
          otherDeductions,
          grossSalary,
          netSalary,
          status: 'PENDING',
        },
      });
      generated++;
    }

    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'PAYROLL', details: `Generated ${generated} payroll slips for ${month}/${year}` });
    res.status(201).json({ message: `Generated ${generated} salary slips dynamically`, count: generated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/mark-paid', authenticate, requirePermission('payroll.approve'), async (req, res, next) => {
  try {
    const payroll = await prisma.payroll.update({
      where: { id: req.params.id },
      data: { status: 'PAID', paymentDate: new Date(), paymentMode: req.body.paymentMode || 'BANK_TRANSFER' },
    });
    res.json({ payroll });
  } catch (err) {
    next(err);
  }
});

export default router;

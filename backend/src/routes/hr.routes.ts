import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';
import { hashPassword } from '../utils/password';

const router = Router();

// Employee directory (Teachers + Staff)
router.get('/employees', authenticate, requirePermission('hr.view'), async (req, res, next) => {
  try {
    const { type, search, department } = req.query as Record<string, string>;
    const tWhere: any = {};
    const sWhere: any = {};
    if (department) {
      tWhere.department = department;
      sWhere.department = department;
    }
    if (search?.trim()) {
      const q = search.trim();
      tWhere.OR = [{ firstName: { contains: q } }, { lastName: { contains: q } }, { employeeId: { contains: q } }];
      sWhere.OR = [{ firstName: { contains: q } }, { lastName: { contains: q } }, { employeeId: { contains: q } }];
    }

    const [teachers, staff] = await Promise.all([
      type === 'STAFF'
        ? Promise.resolve([])
        : prisma.teacher.findMany({
            where: tWhere,
            orderBy: { employeeId: 'asc' },
            include: {
              classSections: { include: { schoolClass: { select: { name: true } } } },
              subjectMappings: { include: { subject: { select: { name: true } }, schoolClass: { select: { name: true } } } },
              salaryStructure: true,
            },
          }),
      type === 'TEACHER'
        ? Promise.resolve([])
        : prisma.staff.findMany({
            where: sWhere,
            orderBy: { employeeId: 'asc' },
            include: { salaryStructure: true },
          }),
    ]);

    res.json({ teachers, staff });
  } catch (err) {
    next(err);
  }
});

// Register Teacher
router.post('/teachers', authenticate, requirePermission('hr.create'), async (req, res, next) => {
  try {
    const count = await prisma.teacher.count();
    const employeeId = `EMP-T-${String(count + 1).padStart(3, '0')}`;
    let userId: string | null = null;
    if (req.body.createLogin !== false) {
      const role = await prisma.role.findUnique({ where: { name: 'TEACHER' } });
      if (role) {
        const u = await prisma.user.create({
          data: {
            schoolId: req.user!.schoolId,
            roleId: role.id,
            email: req.body.email.toLowerCase(),
            username: employeeId.toLowerCase(),
            passwordHash: await hashPassword('Demo@123'),
            fullName: `${req.body.firstName} ${req.body.lastName}`,
            phone: req.body.phone,
          },
        });
        userId = u.id;
      }
    }

    const teacher = await prisma.teacher.create({
      data: {
        userId,
        employeeId,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        gender: req.body.gender || 'Female',
        phone: req.body.phone,
        email: req.body.email.toLowerCase(),
        address: req.body.address,
        qualification: req.body.qualification || 'M.Sc., B.Ed.',
        experienceYears: Number(req.body.experienceYears || 2),
        department: req.body.department,
        designation: req.body.designation || 'Teacher',
        joiningDate: req.body.joiningDate ? new Date(req.body.joiningDate) : new Date(),
      },
    });
    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'HR', entityId: teacher.id, details: `Registered teacher ${employeeId}` });
    res.status(201).json({ teacher });
  } catch (err) {
    next(err);
  }
});

// Register Non-teaching Staff
router.post('/staff', authenticate, requirePermission('hr.create'), async (req, res, next) => {
  try {
    const count = await prisma.staff.count();
    const employeeId = `EMP-S-${String(count + 1).padStart(3, '0')}`;
    const staff = await prisma.staff.create({
      data: {
        employeeId,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        gender: req.body.gender || 'Male',
        phone: req.body.phone,
        email: req.body.email.toLowerCase(),
        address: req.body.address,
        qualification: req.body.qualification,
        experienceYears: Number(req.body.experienceYears || 2),
        department: req.body.department,
        designation: req.body.designation,
        joiningDate: req.body.joiningDate ? new Date(req.body.joiningDate) : new Date(),
      },
    });
    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'HR', entityId: staff.id, details: `Registered staff ${employeeId}` });
    res.status(201).json({ staff });
  } catch (err) {
    next(err);
  }
});

router.patch('/teachers/:id', authenticate, requirePermission('hr.edit'), async (req, res, next) => {
  try {
    const teacher = await prisma.teacher.update({
      where: { id: req.params.id },
      data: { status: req.body.status, department: req.body.department, designation: req.body.designation, phone: req.body.phone },
    });
    res.json({ teacher });
  } catch (err) {
    next(err);
  }
});

router.patch('/staff/:id', authenticate, requirePermission('hr.edit'), async (req, res, next) => {
  try {
    const staff = await prisma.staff.update({
      where: { id: req.params.id },
      data: { status: req.body.status, department: req.body.department, designation: req.body.designation, phone: req.body.phone },
    });
    res.json({ staff });
  } catch (err) {
    next(err);
  }
});

// Leave Management
router.get('/leaves', authenticate, async (req, res, next) => {
  try {
    const { status, applicantType } = req.query as Record<string, string>;
    const where: any = {};
    if (status) where.status = status;
    if (applicantType) where.applicantType = applicantType;

    const leaves = await prisma.leaveApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        teacher: { select: { firstName: true, lastName: true, employeeId: true, department: true } },
        staff: { select: { firstName: true, lastName: true, employeeId: true, department: true } },
        student: { select: { firstName: true, lastName: true, admissionNumber: true, schoolClass: { select: { name: true } } } },
      },
    });
    res.json({ leaves });
  } catch (err) {
    next(err);
  }
});

router.post('/leaves', authenticate, async (req, res, next) => {
  try {
    const from = new Date(req.body.fromDate);
    const to = new Date(req.body.toDate);
    const daysCount = Math.max(1, Math.round((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)) + 1);

    const leave = await prisma.leaveApplication.create({
      data: {
        applicantType: req.body.applicantType,
        teacherId: req.body.teacherId || req.user!.teacherId || null,
        staffId: req.body.staffId || req.user!.staffId || null,
        studentId: req.body.studentId || req.user!.studentId || null,
        leaveType: req.body.leaveType || 'CASUAL',
        fromDate: from,
        toDate: to,
        daysCount,
        reason: req.body.reason,
      },
    });
    res.status(201).json({ leave });
  } catch (err) {
    next(err);
  }
});

router.patch('/leaves/:id/review', authenticate, requirePermission('hr.approve'), async (req, res, next) => {
  try {
    const status = req.body.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';
    const leave = await prisma.leaveApplication.update({
      where: { id: req.params.id },
      data: {
        status,
        reviewedBy: req.user!.fullName,
        reviewNote: req.body.reviewNote,
        reviewedAt: new Date(),
      },
    });
    await logAudit({ userId: req.user!.id, action: status === 'APPROVED' ? 'APPROVE' : 'REJECT', module: 'HR', entityId: leave.id, details: `Leave ${status}` });
    res.json({ leave });
  } catch (err) {
    next(err);
  }
});

export default router;

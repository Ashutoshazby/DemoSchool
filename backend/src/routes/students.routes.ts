import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { logAudit } from '../middleware/audit';
import { upload } from '../middleware/upload';
import { hashPassword } from '../utils/password';

const router = Router();

router.get('/', authenticate, requirePermission('students.view'), async (req, res, next) => {
  try {
    const {
      search = '',
      classId,
      sectionId,
      status,
      page = '1',
      limit = '25',
    } = req.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));
    const skip = (pageNum - 1) * take;

    const where: any = {};
    if (classId) where.classId = classId;
    if (sectionId) where.sectionId = sectionId;
    if (status) where.status = status;
    if (search.trim()) {
      const q = search.trim();
      where.OR = [
        { firstName: { contains: q } },
        { lastName: { contains: q } },
        { admissionNumber: { contains: q } },
        { studentIdCode: { contains: q } },
        { phone: { contains: q } },
      ];
    }

    const [total, students] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        skip,
        take,
        orderBy: [{ schoolClass: { numericOrder: 'asc' } }, { section: { name: 'asc' } }, { rollNumber: 'asc' }],
        include: {
          schoolClass: { select: { id: true, name: true } },
          section: { select: { id: true, name: true } },
          session: { select: { id: true, name: true } },
          parents: { include: { parent: true } },
        },
      }),
    ]);

    res.json({
      students,
      pagination: { total, page: pageNum, limit: take, totalPages: Math.ceil(total / take) },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticate, requirePermission('students.view'), async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({
      where: { id: req.params.id },
      include: {
        schoolClass: true,
        section: true,
        session: true,
        parents: { include: { parent: true } },
        documents: true,
        discounts: { include: { discount: true } },
        feeInvoices: { orderBy: { issueDate: 'desc' }, include: { items: true, payments: true } },
        attendances: { orderBy: { date: 'desc' }, take: 30 },
        reportCards: { include: { exam: true } },
        transportAlloc: { include: { route: { include: { vehicle: true } } } },
        bookTransactions: { include: { book: true }, orderBy: { issueDate: 'desc' }, take: 10 },
      },
    });
    if (!student) return res.status(404).json({ error: 'Student not found' });
    res.json({ student });
  } catch (err) {
    next(err);
  }
});

const createStudentSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  gender: z.string().min(1),
  dateOfBirth: z.string().min(1),
  bloodGroup: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().min(3),
  city: z.string().default('Bengaluru'),
  state: z.string().default('Karnataka'),
  postalCode: z.string().default('560102'),
  emergencyName: z.string().min(2),
  emergencyPhone: z.string().min(6),
  emergencyRel: z.string().default('Parent'),
  previousSchool: z.string().optional(),
  previousGrade: z.string().optional(),
  classId: z.string().min(1),
  sectionId: z.string().min(1),
  rollNumber: z.number().int().optional(),
  parentName: z.string().min(2),
  parentPhone: z.string().min(6),
  parentEmail: z.string().optional(),
  parentRelationship: z.string().default('Father'),
  createLoginAccount: z.boolean().optional(),
});

router.post('/', authenticate, requirePermission('students.create'), validateBody(createStudentSchema), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active academic session' });

    const count = await prisma.student.count();
    const seq = count + 1;
    const admissionNumber = `ADM-2026-${String(seq).padStart(4, '0')}`;
    const studentIdCode = `DS-2026-${String(seq).padStart(4, '0')}`;

    let userId: string | null = null;
    if (req.body.createLoginAccount && req.body.email) {
      const role = await prisma.role.findUnique({ where: { name: 'STUDENT' } });
      if (role) {
        const user = await prisma.user.create({
          data: {
            schoolId: req.user!.schoolId,
            roleId: role.id,
            email: req.body.email.toLowerCase(),
            username: studentIdCode.toLowerCase(),
            passwordHash: await hashPassword('Demo@123'),
            fullName: `${req.body.firstName} ${req.body.lastName}`,
            phone: req.body.phone,
          },
        });
        userId = user.id;
      }
    }

    const student = await prisma.student.create({
      data: {
        userId,
        admissionNumber,
        studentIdCode,
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        gender: req.body.gender,
        dateOfBirth: new Date(req.body.dateOfBirth),
        bloodGroup: req.body.bloodGroup,
        email: req.body.email,
        phone: req.body.phone,
        address: req.body.address,
        city: req.body.city,
        state: req.body.state,
        postalCode: req.body.postalCode,
        emergencyName: req.body.emergencyName,
        emergencyPhone: req.body.emergencyPhone,
        emergencyRel: req.body.emergencyRel,
        previousSchool: req.body.previousSchool,
        previousGrade: req.body.previousGrade,
        sessionId: session.id,
        classId: req.body.classId,
        sectionId: req.body.sectionId,
        rollNumber: req.body.rollNumber,
      },
      include: { schoolClass: true, section: true },
    });

    const parent = await prisma.parent.create({
      data: {
        fullName: req.body.parentName,
        relationship: req.body.parentRelationship,
        phone: req.body.parentPhone,
        email: req.body.parentEmail,
        address: req.body.address,
      },
    });
    await prisma.studentParent.create({ data: { studentId: student.id, parentId: parent.id, isPrimary: true } });

    await logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      module: 'STUDENTS',
      entityId: student.id,
      details: `Created student ${student.firstName} ${student.lastName} (${admissionNumber})`,
      ipAddress: req.ip,
    });

    res.status(201).json({ student });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticate, requirePermission('students.edit'), async (req, res, next) => {
  try {
    const allowedFields: any = {};
    const keys = [
      'firstName', 'lastName', 'gender', 'bloodGroup', 'email', 'phone',
      'address', 'city', 'state', 'postalCode', 'emergencyName', 'emergencyPhone',
      'emergencyRel', 'classId', 'sectionId', 'rollNumber', 'status', 'medicalNotes',
    ];
    for (const k of keys) {
      if (req.body[k] !== undefined) allowedFields[k] = req.body[k];
    }
    if (req.body.dateOfBirth) allowedFields.dateOfBirth = new Date(req.body.dateOfBirth);

    const student = await prisma.student.update({
      where: { id: req.params.id },
      data: allowedFields,
      include: { schoolClass: true, section: true },
    });

    await logAudit({
      userId: req.user!.id,
      action: 'UPDATE',
      module: 'STUDENTS',
      entityId: student.id,
      details: `Updated student ${student.admissionNumber}`,
      ipAddress: req.ip,
    });

    res.json({ student });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requirePermission('students.delete'), async (req, res, next) => {
  try {
    await prisma.student.delete({ where: { id: req.params.id } });
    await logAudit({
      userId: req.user!.id,
      action: 'DELETE',
      module: 'STUDENTS',
      entityId: req.params.id,
      details: 'Deleted student record',
      ipAddress: req.ip,
    });
    res.json({ message: 'Student record deleted' });
  } catch (err) {
    next(err);
  }
});

// Promote or transfer students
const promoteSchema = z.object({
  studentIds: z.array(z.string()).min(1),
  targetClassId: z.string().min(1),
  targetSectionId: z.string().min(1),
  targetSessionId: z.string().optional(),
});

router.post('/promote', authenticate, requirePermission('students.edit'), validateBody(promoteSchema), async (req, res, next) => {
  try {
    const { studentIds, targetClassId, targetSectionId, targetSessionId } = req.body;
    const data: any = { classId: targetClassId, sectionId: targetSectionId, status: 'ACTIVE' };
    if (targetSessionId) data.sessionId = targetSessionId;

    const result = await prisma.student.updateMany({
      where: { id: { in: studentIds } },
      data,
    });

    await logAudit({
      userId: req.user!.id,
      action: 'UPDATE',
      module: 'STUDENTS',
      details: `Promoted ${result.count} students to class ${targetClassId}`,
      ipAddress: req.ip,
    });

    res.json({ message: `Promoted ${result.count} students successfully`, count: result.count });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/transfer', authenticate, requirePermission('students.edit'), async (req, res, next) => {
  try {
    const status = req.body.status === 'WITHDRAWN' ? 'WITHDRAWN' : 'TRANSFERRED';
    const student = await prisma.student.update({
      where: { id: req.params.id },
      data: { status },
    });
    await logAudit({
      userId: req.user!.id,
      action: 'UPDATE',
      module: 'STUDENTS',
      entityId: student.id,
      details: `Marked student ${student.admissionNumber} as ${status}`,
      ipAddress: req.ip,
    });
    res.json({ student });
  } catch (err) {
    next(err);
  }
});

// Document & photo upload
router.post('/:id/documents', authenticate, requirePermission('students.edit'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const fileUrl = `/uploads/${req.file.filename}`;
    const doc = await prisma.document.create({
      data: {
        ownerType: 'STUDENT',
        studentId: req.params.id,
        title: req.body.title || req.file.originalname,
        fileType: req.file.mimetype,
        fileUrl,
        fileSize: req.file.size,
      },
    });
    if (req.body.isPhoto === 'true') {
      await prisma.student.update({ where: { id: req.params.id }, data: { photoUrl: fileUrl } });
    }
    res.status(201).json({ document: doc });
  } catch (err) {
    next(err);
  }
});

export default router;

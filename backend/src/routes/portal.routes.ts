import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';

const router = Router();

// Helper to get full student dashboard bundle
async function getStudentBundle(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      schoolClass: true,
      section: { include: { classTeacher: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } } } },
      session: true,
      parents: { include: { parent: true } },
      transportAlloc: { include: { route: { include: { vehicle: { include: { driver: true } } } } } },
    },
  });
  if (!student) return null;

  const [attendance, invoices, payments, reportCards, marks, homework, notices, timetable, libraryTx, examSchedules] =
    await Promise.all([
      prisma.attendance.findMany({ where: { studentId }, orderBy: { date: 'desc' }, take: 30 }),
      prisma.feeInvoice.findMany({ where: { studentId }, orderBy: { issueDate: 'desc' }, include: { items: true } }),
      prisma.feePayment.findMany({ where: { studentId }, orderBy: { paymentDate: 'desc' }, include: { invoice: true } }),
      prisma.reportCard.findMany({ where: { studentId }, include: { exam: true }, orderBy: { publishedAt: 'desc' } }),
      prisma.mark.findMany({ where: { studentId }, include: { subject: true, exam: true } }),
      prisma.assignment.findMany({
        where: { classId: student.classId },
        orderBy: { dueDate: 'asc' },
        include: {
          subject: true,
          teacher: { select: { firstName: true, lastName: true } },
          submissions: { where: { studentId } },
        },
      }),
      prisma.notice.findMany({
        where: { status: 'PUBLISHED', targetAudience: { in: ['ALL', 'STUDENTS', 'PARENTS'] } },
        orderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }],
        take: 10,
      }),
      prisma.timetable.findMany({
        where: { classId: student.classId, sectionId: student.sectionId },
        orderBy: [{ dayOfWeek: 'asc' }, { periodNo: 'asc' }],
        include: { subject: true, teacher: { select: { firstName: true, lastName: true } } },
      }),
      prisma.bookTransaction.findMany({
        where: { studentId },
        include: { book: true },
        orderBy: { issueDate: 'desc' },
      }),
      prisma.examSchedule.findMany({
        where: { exam: { OR: [{ classId: student.classId }, { classId: null }] } },
        include: { subject: true, exam: true },
        orderBy: { examDate: 'asc' },
      }),
    ]);

  const attPresent = attendance.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
  const attendancePercentage = attendance.length ? Math.round((attPresent / attendance.length) * 100) : 0;
  const pendingFeeTotal = invoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount), 0);

  return {
    student,
    attendance,
    attendancePercentage,
    invoices,
    payments,
    pendingFeeTotal,
    reportCards,
    marks,
    homework,
    notices,
    timetable,
    libraryTx,
    examSchedules,
  };
}

// Student Portal endpoint
router.get('/student', authenticate, async (req, res, next) => {
  try {
    let studentId = req.user!.studentId;
    if (!studentId && req.query.studentId) studentId = req.query.studentId as string;
    if (!studentId) {
      const first = await prisma.student.findFirst({ where: { status: 'ACTIVE' } });
      studentId = first?.id;
    }
    if (!studentId) return res.status(404).json({ error: 'No student profile found' });

    const bundle = await getStudentBundle(studentId);
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

// Parent Portal endpoint (supports multiple children under one parent!)
router.get('/parent', authenticate, async (req, res, next) => {
  try {
    let parentId = req.user!.parentId;
    if (!parentId) {
      const firstParent = await prisma.parent.findFirst({ where: { userId: { not: null } } });
      parentId = firstParent?.id;
    }
    if (!parentId) return res.status(404).json({ error: 'No parent profile found' });

    const parent = await prisma.parent.findUnique({
      where: { id: parentId },
      include: {
        children: {
          include: {
            student: {
              include: { schoolClass: true, section: true },
            },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          include: { teacher: { select: { id: true, firstName: true, lastName: true, department: true } } },
        },
      },
    });

    if (!parent) return res.status(404).json({ error: 'Parent not found' });

    const selectedChildId = (req.query.childId as string) || parent.children[0]?.studentId;
    const childBundle = selectedChildId ? await getStudentBundle(selectedChildId) : null;
    const teachers = await prisma.teacher.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, firstName: true, lastName: true, department: true },
      take: 20,
    });

    res.json({
      parent,
      children: parent.children.map((c) => c.student),
      selectedChildId,
      childBundle,
      teachers,
    });
  } catch (err) {
    next(err);
  }
});

// Parent sends message to Teacher
router.post('/parent/message', authenticate, async (req, res, next) => {
  try {
    const parentId = req.user!.parentId || req.body.parentId;
    if (!parentId) return res.status(400).json({ error: 'Parent profile required' });

    const msg = await prisma.parentTeacherMessage.create({
      data: {
        parentId,
        teacherId: req.body.teacherId,
        sender: 'PARENT',
        subject: req.body.subject,
        message: req.body.message,
      },
      include: { teacher: { select: { firstName: true, lastName: true } } },
    });
    res.status(201).json({ message: msg });
  } catch (err) {
    next(err);
  }
});

// Teacher Portal endpoint
router.get('/teacher', authenticate, async (req, res, next) => {
  try {
    let teacherId = req.user!.teacherId;
    if (!teacherId) {
      const first = await prisma.teacher.findFirst();
      teacherId = first?.id;
    }
    if (!teacherId) return res.status(404).json({ error: 'Teacher profile not found' });

    const [teacher, classSections, subjectMappings, timetable, assignments, leaves, notices] = await Promise.all([
      prisma.teacher.findUnique({ where: { id: teacherId }, include: { salaryStructure: true } }),
      prisma.section.findMany({
        where: { classTeacherId: teacherId },
        include: { schoolClass: true, _count: { select: { students: true } } },
      }),
      prisma.classSubject.findMany({
        where: { teacherId },
        include: { schoolClass: true, subject: true },
      }),
      prisma.timetable.findMany({
        where: { teacherId },
        orderBy: [{ dayOfWeek: 'asc' }, { periodNo: 'asc' }],
        include: { schoolClass: true, section: true, subject: true },
      }),
      prisma.assignment.findMany({
        where: { teacherId },
        orderBy: { dueDate: 'asc' },
        include: { schoolClass: true, subject: true, _count: { select: { submissions: true } } },
      }),
      prisma.leaveApplication.findMany({ where: { teacherId }, orderBy: { createdAt: 'desc' } }),
      prisma.notice.findMany({
        where: { status: 'PUBLISHED', targetAudience: { in: ['ALL', 'TEACHERS'] } },
        orderBy: { publishDate: 'desc' },
        take: 8,
      }),
    ]);

    res.json({ teacher, classSections, subjectMappings, timetable, assignments, leaves, notices });
  } catch (err) {
    next(err);
  }
});

export default router;

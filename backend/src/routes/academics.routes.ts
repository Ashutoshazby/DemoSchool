import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

// Overview: Sessions, Classes, Sections, Subjects, Holidays
router.get('/overview', authenticate, async (_req, res, next) => {
  try {
    const [sessions, classes, subjects, holidays, teachers] = await Promise.all([
      prisma.academicSession.findMany({ orderBy: { startDate: 'desc' } }),
      prisma.schoolClass.findMany({
        orderBy: { numericOrder: 'asc' },
        include: {
          sections: {
            orderBy: { name: 'asc' },
            include: {
              classTeacher: { select: { id: true, firstName: true, lastName: true } },
              _count: { select: { students: true } },
            },
          },
          subjects: {
            include: {
              subject: true,
              teacher: { select: { id: true, firstName: true, lastName: true } },
            },
          },
          _count: { select: { students: true } },
        },
      }),
      prisma.subject.findMany({ orderBy: { name: 'asc' } }),
      prisma.holiday.findMany({ orderBy: { date: 'asc' } }),
      prisma.teacher.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true, firstName: true, lastName: true, department: true },
        orderBy: { firstName: 'asc' },
      }),
    ]);

    res.json({ sessions, classes, subjects, holidays, teachers });
  } catch (err) {
    next(err);
  }
});

// Create Academic Session
router.post('/sessions', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    if (req.body.isCurrent) {
      await prisma.academicSession.updateMany({ data: { isCurrent: false } });
    }
    const session = await prisma.academicSession.create({
      data: {
        schoolId: req.user!.schoolId,
        name: req.body.name,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
        isCurrent: Boolean(req.body.isCurrent),
      },
    });
    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
});

// Create Class or Section or Subject
router.post('/classes', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    const schoolClass = await prisma.schoolClass.create({
      data: {
        schoolId: req.user!.schoolId,
        name: req.body.name,
        numericOrder: Number(req.body.numericOrder || 0),
        description: req.body.description,
      },
    });
    res.status(201).json({ schoolClass });
  } catch (err) {
    next(err);
  }
});

router.post('/sections', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    const section = await prisma.section.create({
      data: {
        classId: req.body.classId,
        name: req.body.name,
        roomNumber: req.body.roomNumber,
        capacity: Number(req.body.capacity || 35),
        classTeacherId: req.body.classTeacherId || null,
      },
    });
    res.status(201).json({ section });
  } catch (err) {
    next(err);
  }
});

router.patch('/sections/:id', authenticate, requirePermission('academics.edit'), async (req, res, next) => {
  try {
    const section = await prisma.section.update({
      where: { id: req.params.id },
      data: {
        classTeacherId: req.body.classTeacherId || null,
        roomNumber: req.body.roomNumber,
        capacity: req.body.capacity ? Number(req.body.capacity) : undefined,
      },
    });
    res.json({ section });
  } catch (err) {
    next(err);
  }
});

router.post('/subjects', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    const subject = await prisma.subject.create({
      data: {
        code: req.body.code.toUpperCase(),
        name: req.body.name,
        category: req.body.category || 'CORE',
        description: req.body.description,
      },
    });
    res.status(201).json({ subject });
  } catch (err) {
    next(err);
  }
});

router.post('/class-subjects', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    const mapping = await prisma.classSubject.create({
      data: {
        classId: req.body.classId,
        sectionId: req.body.sectionId || null,
        subjectId: req.body.subjectId,
        teacherId: req.body.teacherId || null,
      },
      include: { subject: true, teacher: true },
    });
    res.status(201).json({ mapping });
  } catch (err) {
    next(err);
  }
});

// Timetable with Teacher & Classroom Conflict Prevention!
router.get('/timetable', authenticate, async (req, res, next) => {
  try {
    const { classId, sectionId, teacherId } = req.query as Record<string, string>;
    const where: any = {};
    if (classId) where.classId = classId;
    if (sectionId) where.sectionId = sectionId;
    if (teacherId) where.teacherId = teacherId;

    const entries = await prisma.timetable.findMany({
      where,
      orderBy: [{ dayOfWeek: 'asc' }, { periodNo: 'asc' }],
      include: {
        schoolClass: { select: { name: true } },
        section: { select: { name: true } },
        subject: { select: { name: true, code: true } },
        teacher: { select: { firstName: true, lastName: true } },
      },
    });
    res.json({ entries });
  } catch (err) {
    next(err);
  }
});

router.post('/timetable', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active session' });

    const { classId, sectionId, subjectId, teacherId, dayOfWeek, periodNo, startTime, endTime, classroom } = req.body;

    // 1. Check teacher conflict
    const teacherConflict = await prisma.timetable.findFirst({
      where: {
        sessionId: session.id,
        teacherId,
        dayOfWeek: Number(dayOfWeek),
        periodNo: Number(periodNo),
        NOT: { AND: [{ classId }, { sectionId }] },
      },
      include: { schoolClass: true, section: true },
    });
    if (teacherConflict) {
      return res.status(409).json({
        error: `Teacher conflict: already assigned to ${teacherConflict.schoolClass.name}-${teacherConflict.section.name} on Day ${dayOfWeek} Period ${periodNo}`,
      });
    }

    // 2. Check classroom conflict
    const roomConflict = await prisma.timetable.findFirst({
      where: {
        sessionId: session.id,
        classroom,
        dayOfWeek: Number(dayOfWeek),
        periodNo: Number(periodNo),
        NOT: { AND: [{ classId }, { sectionId }] },
      },
      include: { schoolClass: true, section: true },
    });
    if (roomConflict) {
      return res.status(409).json({
        error: `Classroom conflict: ${classroom} is already occupied by ${roomConflict.schoolClass.name}-${roomConflict.section.name}`,
      });
    }

    const entry = await prisma.timetable.upsert({
      where: {
        sessionId_classId_sectionId_dayOfWeek_periodNo: {
          sessionId: session.id,
          classId,
          sectionId,
          dayOfWeek: Number(dayOfWeek),
          periodNo: Number(periodNo),
        },
      },
      update: { subjectId, teacherId, startTime, endTime, classroom },
      create: {
        sessionId: session.id,
        classId,
        sectionId,
        subjectId,
        teacherId,
        dayOfWeek: Number(dayOfWeek),
        periodNo: Number(periodNo),
        startTime,
        endTime,
        classroom,
      },
      include: { subject: true, teacher: true },
    });

    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'ACADEMICS', entityId: entry.id, details: `Updated timetable Day ${dayOfWeek} P${periodNo}` });
    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
});

// Holidays
router.post('/holidays', authenticate, requirePermission('academics.create'), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active session' });

    const holiday = await prisma.holiday.create({
      data: {
        sessionId: session.id,
        title: req.body.title,
        date: new Date(req.body.date),
        endDate: req.body.endDate ? new Date(req.body.endDate) : null,
        type: req.body.type || 'HOLIDAY',
        description: req.body.description,
      },
    });
    res.status(201).json({ holiday });
  } catch (err) {
    next(err);
  }
});

export default router;

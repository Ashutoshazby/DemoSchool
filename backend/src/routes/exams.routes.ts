import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { logAudit } from '../middleware/audit';

const router = Router();

function getGradeFromPercent(pct: number): string {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  if (pct >= 35) return 'D';
  return 'F';
}

router.get('/', authenticate, requirePermission('exams.view'), async (_req, res, next) => {
  try {
    const exams = await prisma.examination.findMany({
      orderBy: { startDate: 'desc' },
      include: {
        schoolClass: { select: { id: true, name: true } },
        session: { select: { name: true } },
        schedules: { include: { subject: true }, orderBy: { examDate: 'asc' } },
        _count: { select: { marks: true, reportCards: true } },
      },
    });
    res.json({ exams });
  } catch (err) {
    next(err);
  }
});

const createExamSchema = z.object({
  name: z.string().min(2),
  examType: z.enum(['UNIT_TEST', 'MID_TERM', 'FINAL']),
  classId: z.string().optional(),
  startDate: z.string(),
  endDate: z.string(),
  description: z.string().optional(),
  schedules: z
    .array(
      z.object({
        subjectId: z.string(),
        examDate: z.string(),
        startTime: z.string(),
        endTime: z.string(),
        room: z.string().optional(),
        maxMarks: z.number().default(100),
        passingMarks: z.number().default(35),
      })
    )
    .optional(),
});

router.post('/', authenticate, requirePermission('exams.create'), validateBody(createExamSchema), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active session' });

    const exam = await prisma.examination.create({
      data: {
        sessionId: session.id,
        classId: req.body.classId || null,
        name: req.body.name,
        examType: req.body.examType,
        startDate: new Date(req.body.startDate),
        endDate: new Date(req.body.endDate),
        description: req.body.description,
        schedules: req.body.schedules
          ? {
              create: req.body.schedules.map((s: any) => ({
                subjectId: s.subjectId,
                examDate: new Date(s.examDate),
                startTime: s.startTime,
                endTime: s.endTime,
                room: s.room,
                maxMarks: s.maxMarks,
                passingMarks: s.passingMarks,
              })),
            }
          : undefined,
      },
      include: { schedules: { include: { subject: true } }, schoolClass: true },
    });

    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'EXAMS', entityId: exam.id, details: `Created exam ${exam.name}` });
    res.status(201).json({ exam });
  } catch (err) {
    next(err);
  }
});

// Add schedule item to existing exam
router.post('/:id/schedules', authenticate, requirePermission('exams.edit'), async (req, res, next) => {
  try {
    const sch = await prisma.examSchedule.create({
      data: {
        examId: req.params.id,
        subjectId: req.body.subjectId,
        examDate: new Date(req.body.examDate),
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        room: req.body.room,
        maxMarks: Number(req.body.maxMarks || 100),
        passingMarks: Number(req.body.passingMarks || 35),
      },
      include: { subject: true },
    });
    res.status(201).json({ schedule: sch });
  } catch (err) {
    next(err);
  }
});

// Get marks entry sheet for exam + subject + section
router.get('/:id/marks', authenticate, requirePermission('exams.view'), async (req, res, next) => {
  try {
    const { subjectId, classId, sectionId } = req.query as Record<string, string>;
    const exam = await prisma.examination.findUnique({ where: { id: req.params.id }, include: { schedules: { include: { subject: true } } } });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const targetClassId = classId || exam.classId;
    if (!targetClassId) return res.json({ exam, students: [], marks: [] });

    const students = await prisma.student.findMany({
      where: { classId: targetClassId, ...(sectionId ? { sectionId } : {}), status: 'ACTIVE' },
      orderBy: [{ section: { name: 'asc' } }, { rollNumber: 'asc' }],
      select: { id: true, firstName: true, lastName: true, admissionNumber: true, rollNumber: true, section: { select: { name: true } } },
    });

    const marks = await prisma.mark.findMany({
      where: { examId: exam.id, ...(subjectId ? { subjectId } : {}) },
    });
    const markMap = new Map(marks.map((m) => [`${m.studentId}-${m.subjectId}`, m]));

    res.json({ exam, students, marks, markMap: Object.fromEntries(markMap) });
  } catch (err) {
    next(err);
  }
});

// Save bulk marks
router.post('/:id/marks', authenticate, requirePermission('exams.create'), async (req, res, next) => {
  try {
    const { subjectId, maxMarks = 100, entries } = req.body as {
      subjectId: string;
      maxMarks: number;
      entries: { studentId: string; obtainedMarks: number; isAbsent?: boolean; remarks?: string }[];
    };

    for (const e of entries) {
      const pct = e.isAbsent ? 0 : (e.obtainedMarks / maxMarks) * 100;
      const grade = e.isAbsent ? 'AB' : getGradeFromPercent(pct);
      await prisma.mark.upsert({
        where: { examId_studentId_subjectId: { examId: req.params.id, studentId: e.studentId, subjectId } },
        update: { maxMarks, obtainedMarks: e.isAbsent ? 0 : e.obtainedMarks, isAbsent: !!e.isAbsent, grade, remarks: e.remarks, enteredById: req.user!.id },
        create: {
          examId: req.params.id,
          studentId: e.studentId,
          subjectId,
          maxMarks,
          obtainedMarks: e.isAbsent ? 0 : e.obtainedMarks,
          isAbsent: !!e.isAbsent,
          grade,
          remarks: e.remarks,
          enteredById: req.user!.id,
        },
      });
    }

    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'EXAMS', entityId: req.params.id, details: `Entered ${entries.length} marks` });
    res.json({ message: 'Marks saved successfully' });
  } catch (err) {
    next(err);
  }
});

// Auto-generate Report Cards & Class Ranks
router.post('/:id/generate-results', authenticate, requirePermission('exams.approve'), async (req, res, next) => {
  try {
    const exam = await prisma.examination.findUnique({ where: { id: req.params.id }, include: { schedules: true } });
    if (!exam) return res.status(404).json({ error: 'Exam not found' });

    const marks = await prisma.mark.findMany({ where: { examId: exam.id } });
    const byStudent = new Map<string, { max: number; obtained: number; failedSubject: boolean }>();

    for (const m of marks) {
      if (!byStudent.has(m.studentId)) byStudent.set(m.studentId, { max: 0, obtained: 0, failedSubject: false });
      const b = byStudent.get(m.studentId)!;
      b.max += m.maxMarks;
      b.obtained += m.obtainedMarks;
      if (m.isAbsent || (m.obtainedMarks / m.maxMarks) * 100 < 35) b.failedSubject = true;
    }

    const sorted = Array.from(byStudent.entries())
      .map(([studentId, v]) => ({
        studentId,
        totalMaxMarks: v.max,
        totalObtained: v.obtained,
        percentage: v.max ? Number(((v.obtained / v.max) * 100).toFixed(2)) : 0,
        resultStatus: !v.failedSubject && v.max > 0 ? 'PASS' : 'FAIL',
      }))
      .sort((a, b) => b.percentage - a.percentage);

    for (let i = 0; i < sorted.length; i++) {
      const r = sorted[i];
      await prisma.reportCard.upsert({
        where: { examId_studentId: { examId: exam.id, studentId: r.studentId } },
        update: {
          totalMaxMarks: r.totalMaxMarks,
          totalObtained: r.totalObtained,
          percentage: r.percentage,
          overallGrade: getGradeFromPercent(r.percentage),
          resultStatus: r.resultStatus,
          rankInClass: i + 1,
        },
        create: {
          examId: exam.id,
          studentId: r.studentId,
          totalMaxMarks: r.totalMaxMarks,
          totalObtained: r.totalObtained,
          percentage: r.percentage,
          overallGrade: getGradeFromPercent(r.percentage),
          resultStatus: r.resultStatus,
          rankInClass: i + 1,
          teacherRemarks: r.percentage >= 85 ? 'Outstanding academic performance.' : 'Good effort; maintain consistency.',
        },
      });
    }

    await prisma.examination.update({ where: { id: exam.id }, data: { status: 'PUBLISHED' } });
    await logAudit({ userId: req.user!.id, action: 'APPROVE', module: 'EXAMS', entityId: exam.id, details: `Published results for ${sorted.length} students` });

    res.json({ message: `Generated & published ${sorted.length} report cards`, count: sorted.length });
  } catch (err) {
    next(err);
  }
});

// Get report cards & subject-wise analytics
router.get('/:id/results', authenticate, requirePermission('exams.view'), async (req, res, next) => {
  try {
    const [reportCards, marks] = await Promise.all([
      prisma.reportCard.findMany({
        where: { examId: req.params.id },
        orderBy: { rankInClass: 'asc' },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              admissionNumber: true,
              rollNumber: true,
              schoolClass: { select: { name: true } },
              section: { select: { name: true } },
            },
          },
        },
      }),
      prisma.mark.findMany({
        where: { examId: req.params.id },
        include: { subject: { select: { id: true, name: true, code: true } } },
      }),
    ]);

    // Subject-wise performance summary
    const subAgg = new Map<string, { name: string; total: number; count: number; maxSum: number; passCount: number }>();
    for (const m of marks) {
      if (!subAgg.has(m.subjectId)) {
        subAgg.set(m.subjectId, { name: m.subject.name, total: 0, count: 0, maxSum: 0, passCount: 0 });
      }
      const b = subAgg.get(m.subjectId)!;
      b.total += m.obtainedMarks;
      b.maxSum += m.maxMarks;
      b.count++;
      if (!m.isAbsent && (m.obtainedMarks / m.maxMarks) * 100 >= 35) b.passCount++;
    }

    const subjectPerformance = Array.from(subAgg.values()).map((s) => ({
      subject: s.name,
      avgPercentage: s.maxSum ? Math.round((s.total / s.maxSum) * 100) : 0,
      passRate: s.count ? Math.round((s.passCount / s.count) * 100) : 0,
    }));

    res.json({ reportCards, marks, subjectPerformance });
  } catch (err) {
    next(err);
  }
});

export default router;

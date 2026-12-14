import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { classId, subjectId } = req.query as Record<string, string>;
    const where: any = {};
    if (classId) where.classId = classId;
    if (subjectId) where.subjectId = subjectId;

    if (req.user!.role === 'STUDENT' && req.user!.studentId) {
      const stu = await prisma.student.findUnique({ where: { id: req.user!.studentId } });
      if (stu) where.classId = stu.classId;
    }

    const assignments = await prisma.assignment.findMany({
      where,
      orderBy: { dueDate: 'asc' },
      include: {
        schoolClass: { select: { id: true, name: true } },
        section: { select: { id: true, name: true } },
        subject: { select: { id: true, name: true, code: true } },
        teacher: { select: { id: true, firstName: true, lastName: true } },
        submissions: {
          include: {
            student: { select: { id: true, firstName: true, lastName: true, admissionNumber: true } },
          },
        },
      },
    });
    res.json({ assignments });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requirePermission('homework.create'), upload.single('attachment'), async (req, res, next) => {
  try {
    let teacherId = req.user!.teacherId || req.body.teacherId;
    if (!teacherId) {
      const firstTeacher = await prisma.teacher.findFirst();
      teacherId = firstTeacher?.id;
    }
    if (!teacherId) return res.status(400).json({ error: 'Teacher profile required' });

    const assignment = await prisma.assignment.create({
      data: {
        title: req.body.title,
        description: req.body.description,
        classId: req.body.classId,
        sectionId: req.body.sectionId || null,
        subjectId: req.body.subjectId,
        teacherId,
        attachmentUrl: req.file ? `/uploads/${req.file.filename}` : null,
        dueDate: new Date(req.body.dueDate),
        maxMarks: Number(req.body.maxMarks || 20),
      },
      include: { schoolClass: true, subject: true },
    });
    res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
});

// Student submits assignment
router.post('/:id/submit', authenticate, upload.single('attachment'), async (req, res, next) => {
  try {
    const studentId = req.user!.studentId || req.body.studentId;
    if (!studentId) return res.status(400).json({ error: 'Student ID required' });

    const submission = await prisma.submission.upsert({
      where: { assignmentId_studentId: { assignmentId: req.params.id, studentId } },
      update: {
        content: req.body.content,
        attachmentUrl: req.file ? `/uploads/${req.file.filename}` : undefined,
        status: 'SUBMITTED',
        submittedAt: new Date(),
      },
      create: {
        assignmentId: req.params.id,
        studentId,
        content: req.body.content,
        attachmentUrl: req.file ? `/uploads/${req.file.filename}` : null,
        status: 'SUBMITTED',
      },
    });
    res.status(201).json({ submission });
  } catch (err) {
    next(err);
  }
});

// Teacher grades submission
router.patch('/submissions/:subId/grade', authenticate, requirePermission('homework.edit'), async (req, res, next) => {
  try {
    const submission = await prisma.submission.update({
      where: { id: req.params.subId },
      data: {
        marks: Number(req.body.marks),
        feedback: req.body.feedback,
        status: 'GRADED',
        gradedAt: new Date(),
      },
    });
    res.json({ submission });
  } catch (err) {
    next(err);
  }
});

export default router;

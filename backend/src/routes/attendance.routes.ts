import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { logAudit } from '../middleware/audit';

const router = Router();

function normalizeDate(dateStr: string): Date {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return d;
}

// Get class/section attendance sheet for a specific date
router.get('/', authenticate, requirePermission('attendance.view'), async (req, res, next) => {
  try {
    const { targetType = 'STUDENT', classId, sectionId, date, studentId } = req.query as Record<string, string>;
    const dt = date ? normalizeDate(date) : normalizeDate(new Date().toISOString());
    const nextDt = new Date(dt);
    nextDt.setDate(nextDt.getDate() + 1);

    if (studentId) {
      const records = await prisma.attendance.findMany({
        where: { studentId },
        orderBy: { date: 'desc' },
        take: 60,
      });
      const total = records.length;
      const present = records.filter((r) => r.status === 'PRESENT' || r.status === 'LATE').length;
      return res.json({
        records,
        summary: {
          total,
          present,
          absent: records.filter((r) => r.status === 'ABSENT').length,
          late: records.filter((r) => r.status === 'LATE').length,
          leave: records.filter((r) => r.status === 'LEAVE').length,
          percentage: total ? Math.round((present / total) * 100) : 0,
        },
      });
    }

    if (targetType === 'STUDENT') {
      if (!classId || !sectionId) {
        const recent = await prisma.attendance.findMany({
          where: { targetType: 'STUDENT', date: { gte: dt, lt: nextDt } },
          include: {
            student: { select: { id: true, firstName: true, lastName: true, admissionNumber: true, rollNumber: true } },
          },
          take: 100,
        });
        return res.json({ records: recent });
      }

      const [students, existing] = await Promise.all([
        prisma.student.findMany({
          where: { classId, sectionId, status: 'ACTIVE' },
          orderBy: { rollNumber: 'asc' },
          select: { id: true, firstName: true, lastName: true, admissionNumber: true, rollNumber: true },
        }),
        prisma.attendance.findMany({
          where: { targetType: 'STUDENT', classId, sectionId, date: { gte: dt, lt: nextDt } },
        }),
      ]);

      const byStu = new Map(existing.map((e) => [e.studentId, e]));
      const sheet = students.map((s) => ({
        studentId: s.id,
        rollNumber: s.rollNumber,
        admissionNumber: s.admissionNumber,
        name: `${s.firstName} ${s.lastName}`,
        status: byStu.get(s.id)?.status || 'PRESENT',
        remarks: byStu.get(s.id)?.remarks || '',
        attendanceId: byStu.get(s.id)?.id || null,
        isCorrected: byStu.get(s.id)?.isCorrected || false,
        marked: byStu.has(s.id),
      }));

      return res.json({ date: dt, sheet });
    }

    if (targetType === 'TEACHER') {
      const [teachers, existing] = await Promise.all([
        prisma.teacher.findMany({ orderBy: { employeeId: 'asc' } }),
        prisma.attendance.findMany({ where: { targetType: 'TEACHER', date: { gte: dt, lt: nextDt } } }),
      ]);
      const byT = new Map(existing.map((e) => [e.teacherId, e]));
      const sheet = teachers.map((t) => ({
        teacherId: t.id,
        employeeId: t.employeeId,
        name: `${t.firstName} ${t.lastName}`,
        department: t.department,
        status: byT.get(t.id)?.status || 'PRESENT',
        remarks: byT.get(t.id)?.remarks || '',
        attendanceId: byT.get(t.id)?.id || null,
        marked: byT.has(t.id),
      }));
      return res.json({ date: dt, sheet });
    }

    const [staff, existing] = await Promise.all([
      prisma.staff.findMany({ orderBy: { employeeId: 'asc' } }),
      prisma.attendance.findMany({ where: { targetType: 'STAFF', date: { gte: dt, lt: nextDt } } }),
    ]);
    const byS = new Map(existing.map((e) => [e.staffId, e]));
    const sheet = staff.map((s) => ({
      staffId: s.id,
      employeeId: s.employeeId,
      name: `${s.firstName} ${s.lastName}`,
      department: s.department,
      status: byS.get(s.id)?.status || 'PRESENT',
      remarks: byS.get(s.id)?.remarks || '',
      attendanceId: byS.get(s.id)?.id || null,
      marked: byS.has(s.id),
    }));
    res.json({ date: dt, sheet });
  } catch (err) {
    next(err);
  }
});

const bulkSchema = z.object({
  targetType: z.enum(['STUDENT', 'TEACHER', 'STAFF']),
  date: z.string(),
  classId: z.string().optional(),
  sectionId: z.string().optional(),
  entries: z.array(
    z.object({
      targetId: z.string(),
      status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'LEAVE']),
      remarks: z.string().optional(),
    })
  ),
  notifyParents: z.boolean().optional(),
});

router.post('/bulk', authenticate, requirePermission('attendance.create'), validateBody(bulkSchema), async (req, res, next) => {
  try {
    const dt = normalizeDate(req.body.date);
    const { targetType, classId, sectionId, entries, notifyParents } = req.body;

    let absentStudentIds: string[] = [];

    for (const item of entries) {
      if (targetType === 'STUDENT') {
        await prisma.attendance.upsert({
          where: { studentId_date: { studentId: item.targetId, date: dt } },
          update: { status: item.status, remarks: item.remarks, markedById: req.user!.id },
          create: {
            targetType: 'STUDENT',
            studentId: item.targetId,
            classId,
            sectionId,
            date: dt,
            status: item.status,
            remarks: item.remarks,
            markedById: req.user!.id,
          },
        });
        if (item.status === 'ABSENT') absentStudentIds.push(item.targetId);
      } else if (targetType === 'TEACHER') {
        await prisma.attendance.upsert({
          where: { teacherId_date: { teacherId: item.targetId, date: dt } },
          update: { status: item.status, remarks: item.remarks, markedById: req.user!.id },
          create: {
            targetType: 'TEACHER',
            teacherId: item.targetId,
            date: dt,
            status: item.status,
            remarks: item.remarks,
            markedById: req.user!.id,
          },
        });
      } else {
        await prisma.attendance.upsert({
          where: { staffId_date: { staffId: item.targetId, date: dt } },
          update: { status: item.status, remarks: item.remarks, markedById: req.user!.id },
          create: {
            targetType: 'STAFF',
            staffId: item.targetId,
            date: dt,
            status: item.status,
            remarks: item.remarks,
            markedById: req.user!.id,
          },
        });
      }
    }

    // Notify parents of absent students if requested
    if (notifyParents && absentStudentIds.length > 0) {
      const links = await prisma.studentParent.findMany({
        where: { studentId: { in: absentStudentIds } },
        include: {
          parent: { select: { userId: true } },
          student: { select: { firstName: true, lastName: true } },
        },
      });
      const notifs = links
        .filter((l) => l.parent.userId)
        .map((l) => ({
          userId: l.parent.userId!,
          title: 'Attendance Alert: Student Absent',
          message: `${l.student.firstName} ${l.student.lastName} was marked ABSENT on ${dt.toDateString()}.`,
          type: 'ATTENDANCE',
          link: '/erp/parent-portal',
        }));
      if (notifs.length > 0) await prisma.notification.createMany({ data: notifs });
    }

    await logAudit({
      userId: req.user!.id,
      action: 'CREATE',
      module: 'ATTENDANCE',
      details: `Marked ${entries.length} ${targetType} attendance entries for ${dt.toISOString().slice(0, 10)}`,
      ipAddress: req.ip,
    });

    res.json({ message: 'Attendance saved successfully', count: entries.length });
  } catch (err) {
    next(err);
  }
});

// Authorized attendance correction
const correctSchema = z.object({
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'LEAVE']),
  correctionReason: z.string().min(3, 'Reason for correction is required'),
});

router.patch('/:id/correct', authenticate, requirePermission('attendance.approve'), validateBody(correctSchema), async (req, res, next) => {
  try {
    const updated = await prisma.attendance.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        isCorrected: true,
        correctedById: req.user!.id,
        correctionReason: req.body.correctionReason,
      },
    });
    await logAudit({
      userId: req.user!.id,
      action: 'UPDATE',
      module: 'ATTENDANCE',
      entityId: updated.id,
      details: `Corrected attendance to ${req.body.status}. Reason: ${req.body.correctionReason}`,
      ipAddress: req.ip,
    });
    res.json({ attendance: updated });
  } catch (err) {
    next(err);
  }
});

// Monthly attendance report
router.get('/monthly-report', authenticate, requirePermission('attendance.view'), async (req, res, next) => {
  try {
    const now = new Date();
    const month = parseInt((req.query.month as string) || String(now.getMonth() + 1), 10);
    const year = parseInt((req.query.year as string) || String(now.getFullYear()), 10);
    const classId = req.query.classId as string | undefined;

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const where: any = { targetType: 'STUDENT', date: { gte: start, lt: end } };
    if (classId) where.classId = classId;

    const records = await prisma.attendance.findMany({
      where,
      include: {
        student: {
          select: {
            id: true,
            admissionNumber: true,
            firstName: true,
            lastName: true,
            schoolClass: { select: { name: true } },
            section: { select: { name: true } },
          },
        },
      },
    });

    const summaryMap = new Map<string, any>();
    for (const r of records) {
      if (!r.student) continue;
      if (!summaryMap.has(r.student.id)) {
        summaryMap.set(r.student.id, {
          studentId: r.student.id,
          admissionNumber: r.student.admissionNumber,
          name: `${r.student.firstName} ${r.student.lastName}`,
          className: `${r.student.schoolClass.name} - ${r.student.section.name}`,
          present: 0,
          absent: 0,
          late: 0,
          leave: 0,
          total: 0,
        });
      }
      const row = summaryMap.get(r.student.id)!;
      row.total++;
      if (r.status === 'PRESENT') row.present++;
      else if (r.status === 'ABSENT') row.absent++;
      else if (r.status === 'LATE') row.late++;
      else if (r.status === 'LEAVE') row.leave++;
    }

    const report = Array.from(summaryMap.values()).map((r) => ({
      ...r,
      percentage: r.total ? Math.round(((r.present + r.late) / r.total) * 100) : 0,
    }));

    res.json({ month, year, report });
  } catch (err) {
    next(err);
  }
});

export default router;

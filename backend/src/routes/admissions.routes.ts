import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/', authenticate, requirePermission('admissions.view'), async (req, res, next) => {
  try {
    const { status, search } = req.query as Record<string, string>;
    const where: any = {};
    if (status) where.status = status;
    if (search?.trim()) {
      const q = search.trim();
      where.OR = [
        { applicationNo: { contains: q } },
        { applicantName: { contains: q } },
        { parentName: { contains: q } },
        { parentPhone: { contains: q } },
      ];
    }
    const admissions = await prisma.admission.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { session: { select: { name: true } } },
    });
    res.json({ admissions });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requirePermission('admissions.create'), async (req, res, next) => {
  try {
    const session = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!session) return res.status(400).json({ error: 'No active session' });
    const count = await prisma.admission.count();
    const applicationNo = `APP-2026-${String(count + 101).padStart(4, '0')}`;

    const admission = await prisma.admission.create({
      data: {
        applicationNo,
        sessionId: session.id,
        applicantName: req.body.applicantName,
        gender: req.body.gender,
        dateOfBirth: new Date(req.body.dateOfBirth),
        applyingForClass: req.body.applyingForClass,
        parentName: req.body.parentName,
        parentPhone: req.body.parentPhone,
        parentEmail: req.body.parentEmail,
        address: req.body.address,
        previousSchool: req.body.previousSchool,
        previousMarks: req.body.previousMarks,
        status: req.body.status || 'APPLIED',
      },
    });
    res.status(201).json({ admission });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, requirePermission('admissions.edit'), async (req, res, next) => {
  try {
    const admission = await prisma.admission.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        documentsVerified: req.body.documentsVerified !== undefined ? Boolean(req.body.documentsVerified) : undefined,
        remarks: req.body.remarks,
      },
    });
    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'ADMISSIONS', entityId: admission.id, details: `Updated ${admission.applicationNo} status to ${admission.status}` });
    res.json({ admission });
  } catch (err) {
    next(err);
  }
});

// Convert Approved Application into Student Record!
router.post('/:id/convert', authenticate, requirePermission('admissions.approve'), async (req, res, next) => {
  try {
    const adm = await prisma.admission.findUnique({ where: { id: req.params.id } });
    if (!adm) return res.status(404).json({ error: 'Application not found' });
    if (adm.status === 'ENROLLED' && adm.convertedStudentId) {
      return res.status(400).json({ error: 'Application already converted to a student record' });
    }

    const { classId, sectionId } = req.body;
    const targetClass = classId
      ? await prisma.schoolClass.findUnique({ where: { id: classId }, include: { sections: true } })
      : await prisma.schoolClass.findFirst({ where: { name: adm.applyingForClass }, include: { sections: true } });

    if (!targetClass || targetClass.sections.length === 0) {
      return res.status(400).json({ error: 'Valid target class and section required to enroll student' });
    }
    const targetSectionId = sectionId || targetClass.sections[0].id;

    const parts = adm.applicantName.trim().split(/\s+/);
    const firstName = parts[0] || adm.applicantName;
    const lastName = parts.slice(1).join(' ') || 'Student';

    const stuCount = await prisma.student.count();
    const seq = stuCount + 1;
    const admissionNumber = `ADM-2026-${String(seq).padStart(4, '0')}`;
    const studentIdCode = `DS-2026-${String(seq).padStart(4, '0')}`;

    const student = await prisma.student.create({
      data: {
        admissionNumber,
        studentIdCode,
        firstName,
        lastName,
        gender: adm.gender,
        dateOfBirth: adm.dateOfBirth,
        address: adm.address,
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560102',
        emergencyName: adm.parentName,
        emergencyPhone: adm.parentPhone,
        previousSchool: adm.previousSchool,
        previousGrade: adm.previousMarks,
        sessionId: adm.sessionId,
        classId: targetClass.id,
        sectionId: targetSectionId,
        status: 'ACTIVE',
      },
    });

    const parent = await prisma.parent.create({
      data: {
        fullName: adm.parentName,
        phone: adm.parentPhone,
        email: adm.parentEmail,
        address: adm.address,
      },
    });
    await prisma.studentParent.create({ data: { studentId: student.id, parentId: parent.id, isPrimary: true } });

    const updatedAdm = await prisma.admission.update({
      where: { id: adm.id },
      data: { status: 'ENROLLED', convertedStudentId: student.id, documentsVerified: true },
    });

    await logAudit({ userId: req.user!.id, action: 'APPROVE', module: 'ADMISSIONS', entityId: student.id, details: `Converted ${adm.applicationNo} to student ${admissionNumber}` });
    res.status(201).json({ student, admission: updatedAdm });
  } catch (err) {
    next(err);
  }
});

export default router;

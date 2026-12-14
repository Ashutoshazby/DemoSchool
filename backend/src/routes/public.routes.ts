import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { validateBody } from '../middleware/validate';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/home', async (_req, res, next) => {
  try {
    const [school, sections, notices, classes, teachers, holidays] = await Promise.all([
      prisma.school.findFirst(),
      prisma.publicContent.findMany({ where: { isActive: true } }),
      prisma.notice.findMany({
        where: { status: 'PUBLISHED', targetAudience: { in: ['ALL', 'STUDENTS', 'PARENTS'] } },
        orderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }],
        take: 6,
      }),
      prisma.schoolClass.findMany({
        orderBy: { numericOrder: 'asc' },
        include: {
          subjects: { include: { subject: true } },
          _count: { select: { students: true, sections: true } },
        },
      }),
      prisma.teacher.findMany({
        where: { status: 'ACTIVE' },
        orderBy: { experienceYears: 'desc' },
        take: 12,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          qualification: true,
          department: true,
          designation: true,
          experienceYears: true,
        },
      }),
      prisma.holiday.findMany({ orderBy: { date: 'asc' }, take: 6 }),
    ]);

    const contentMap: Record<string, any> = {};
    for (const sec of sections) {
      let parsedBody: any = sec.body;
      try {
        parsedBody = JSON.parse(sec.body);
      } catch {
        // plain string
      }
      contentMap[sec.section] = {
        id: sec.id,
        title: sec.title,
        subtitle: sec.subtitle,
        body: parsedBody,
        imageUrl: sec.imageUrl,
      };
    }

    res.json({ school, content: contentMap, notices, classes, teachers, holidays });
  } catch (err) {
    next(err);
  }
});

const enquirySchema = z.object({
  applicantName: z.string().min(2),
  gender: z.string().min(1),
  dateOfBirth: z.string().min(1),
  applyingForClass: z.string().min(1),
  parentName: z.string().min(2),
  parentPhone: z.string().min(7),
  parentEmail: z.string().email(),
  address: z.string().min(5),
  previousSchool: z.string().optional(),
  previousMarks: z.string().optional(),
  isFullApplication: z.boolean().optional(),
});

router.post('/admission-enquiry', validateBody(enquirySchema), async (req, res, next) => {
  try {
    const currentSession = await prisma.academicSession.findFirst({ where: { isCurrent: true } });
    if (!currentSession) return res.status(400).json({ error: 'No active academic session configured' });

    const count = await prisma.admission.count();
    const applicationNo = `APP-2026-${String(count + 101).padStart(4, '0')}`;

    const admission = await prisma.admission.create({
      data: {
        applicationNo,
        sessionId: currentSession.id,
        applicantName: req.body.applicantName,
        gender: req.body.gender,
        dateOfBirth: new Date(req.body.dateOfBirth),
        applyingForClass: req.body.applyingForClass,
        parentName: req.body.parentName,
        parentPhone: req.body.parentPhone,
        parentEmail: req.body.parentEmail,
        address: req.body.address,
        previousSchool: req.body.previousSchool || null,
        previousMarks: req.body.previousMarks || null,
        status: req.body.isFullApplication ? 'APPLIED' : 'ENQUIRY',
      },
    });

    await logAudit({
      action: 'CREATE',
      module: 'ADMISSIONS',
      entityId: admission.id,
      details: `Public admission enquiry ${applicationNo} submitted for ${admission.applicantName}`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      message: 'Application submitted successfully! Our Admissions Desk will reach out shortly.',
      applicationNo: admission.applicationNo,
      admission,
    });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  subject: z.string().min(2),
  message: z.string().min(5),
});

router.post('/contact', validateBody(contactSchema), async (req, res, next) => {
  try {
    await logAudit({
      action: 'CREATE',
      module: 'PUBLIC_CONTACT',
      details: `Contact inquiry from ${req.body.name} (${req.body.email}): ${req.body.subject} — ${req.body.message}`,
      ipAddress: req.ip,
    });
    res.status(201).json({ message: 'Thank you for contacting Demo School. We will respond within 24 hours.' });
  } catch (err) {
    next(err);
  }
});

export default router;

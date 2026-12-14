import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { category, status, targetAudience } = req.query as Record<string, string>;
    const where: any = {};
    if (category) where.category = category;
    if (status) where.status = status;
    if (targetAudience) where.targetAudience = targetAudience;

    if (req.user!.role === 'STUDENT' || req.user!.role === 'PARENT') {
      where.status = 'PUBLISHED';
    }

    const notices = await prisma.notice.findMany({
      where,
      orderBy: [{ isPinned: 'desc' }, { publishDate: 'desc' }],
      include: {
        schoolClass: { select: { name: true } },
        createdBy: { select: { fullName: true } },
      },
    });
    res.json({ notices });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requirePermission('notices.create'), async (req, res, next) => {
  try {
    const notice = await prisma.notice.create({
      data: {
        title: req.body.title,
        content: req.body.content,
        category: req.body.category || 'GENERAL',
        targetAudience: req.body.targetAudience || 'ALL',
        classId: req.body.classId || null,
        publishDate: req.body.publishDate ? new Date(req.body.publishDate) : new Date(),
        expiryDate: req.body.expiryDate ? new Date(req.body.expiryDate) : null,
        status: req.body.status || 'PUBLISHED',
        isPinned: Boolean(req.body.isPinned),
        createdById: req.user!.id,
      },
    });
    res.status(201).json({ notice });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, requirePermission('notices.edit'), async (req, res, next) => {
  try {
    const notice = await prisma.notice.update({
      where: { id: req.params.id },
      data: {
        title: req.body.title,
        content: req.body.content,
        status: req.body.status,
        isPinned: req.body.isPinned,
      },
    });
    res.json({ notice });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requirePermission('notices.delete'), async (req, res, next) => {
  try {
    await prisma.notice.delete({ where: { id: req.params.id } });
    res.json({ message: 'Notice deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;

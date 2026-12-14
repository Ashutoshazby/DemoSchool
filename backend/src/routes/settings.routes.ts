import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { hashPassword } from '../utils/password';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/school', authenticate, async (_req, res, next) => {
  try {
    const school = await prisma.school.findFirst();
    res.json({ school });
  } catch (err) {
    next(err);
  }
});

router.put('/school', authenticate, requirePermission('settings.edit'), async (req, res, next) => {
  try {
    const school = await prisma.school.findFirst();
    if (!school) return res.status(404).json({ error: 'School record not found' });

    const updated = await prisma.school.update({
      where: { id: school.id },
      data: {
        name: req.body.name,
        tagline: req.body.tagline,
        address: req.body.address,
        city: req.body.city,
        state: req.body.state,
        postalCode: req.body.postalCode,
        phone: req.body.phone,
        email: req.body.email,
        principalName: req.body.principalName,
        affiliationNumber: req.body.affiliationNumber,
        gradingConfig: typeof req.body.gradingConfig === 'string' ? req.body.gradingConfig : JSON.stringify(req.body.gradingConfig || []),
        attendanceSettings: typeof req.body.attendanceSettings === 'string' ? req.body.attendanceSettings : JSON.stringify(req.body.attendanceSettings || {}),
        feeSettings: typeof req.body.feeSettings === 'string' ? req.body.feeSettings : JSON.stringify(req.body.feeSettings || {}),
        notificationSettings: typeof req.body.notificationSettings === 'string' ? req.body.notificationSettings : JSON.stringify(req.body.notificationSettings || {}),
      },
    });
    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'SETTINGS', details: 'Updated school profile and system settings' });
    res.json({ school: updated });
  } catch (err) {
    next(err);
  }
});

// User Management (Activation/Deactivation, Creation)
router.get('/users', authenticate, requirePermission('settings.view'), async (_req, res, next) => {
  try {
    const [users, roles, permissions] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          username: true,
          fullName: true,
          phone: true,
          isActive: true,
          lastLoginAt: true,
          role: { select: { id: true, name: true, displayName: true } },
        },
      }),
      prisma.role.findMany({
        include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
        orderBy: { name: 'asc' },
      }),
      prisma.permission.findMany({ orderBy: [{ module: 'asc' }, { action: 'asc' }] }),
    ]);
    res.json({ users, roles, permissions });
  } catch (err) {
    next(err);
  }
});

router.post('/users', authenticate, requirePermission('settings.edit'), async (req, res, next) => {
  try {
    const user = await prisma.user.create({
      data: {
        schoolId: req.user!.schoolId,
        roleId: req.body.roleId,
        email: req.body.email.toLowerCase(),
        username: req.body.username.toLowerCase(),
        passwordHash: await hashPassword(req.body.password || 'Demo@123'),
        fullName: req.body.fullName,
        phone: req.body.phone,
        isActive: true,
      },
      include: { role: true },
    });
    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'USERS', entityId: user.id, details: `Created user ${user.email}` });
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/toggle-active', authenticate, requirePermission('settings.edit'), async (req, res, next) => {
  try {
    const target = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!target) return res.status(404).json({ error: 'User not found' });

    const updated = await prisma.user.update({
      where: { id: target.id },
      data: { isActive: !target.isActive },
    });
    if (!updated.isActive) {
      await prisma.userSession.updateMany({ where: { userId: updated.id }, data: { isActive: false } });
    }
    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'USERS', entityId: updated.id, details: `${updated.isActive ? 'Activated' : 'Deactivated'} user ${updated.email}` });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Update role permissions
router.put('/roles/:roleId/permissions', authenticate, requirePermission('settings.edit'), async (req, res, next) => {
  try {
    const { permissionIds } = req.body as { permissionIds: string[] };
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: req.params.roleId } }),
      prisma.rolePermission.createMany({
        data: permissionIds.map((pid) => ({ roleId: req.params.roleId, permissionId: pid })),
      }),
    ]);
    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'ROLES', entityId: req.params.roleId, details: `Updated permissions (${permissionIds.length})` });
    res.json({ message: 'Role permissions updated' });
  } catch (err) {
    next(err);
  }
});

// Public Website CMS management
router.get('/public-cms', authenticate, async (_req, res, next) => {
  try {
    const sections = await prisma.publicContent.findMany({ orderBy: { section: 'asc' } });
    res.json({ sections });
  } catch (err) {
    next(err);
  }
});

router.put('/public-cms/:section', authenticate, requirePermission('public_cms.edit'), async (req, res, next) => {
  try {
    const bodyStr = typeof req.body.body === 'string' ? req.body.body : JSON.stringify(req.body.body);
    const content = await prisma.publicContent.upsert({
      where: { section: req.params.section },
      update: { title: req.body.title, subtitle: req.body.subtitle, body: bodyStr, isActive: req.body.isActive ?? true },
      create: { section: req.params.section, title: req.body.title, subtitle: req.body.subtitle, body: bodyStr },
    });
    await logAudit({ userId: req.user!.id, action: 'UPDATE', module: 'PUBLIC_CMS', details: `Updated public website section ${req.params.section}` });
    res.json({ content });
  } catch (err) {
    next(err);
  }
});

// Audit Logs
router.get('/audit-logs', authenticate, requirePermission('settings.view'), async (_req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 150,
      include: { user: { select: { fullName: true, email: true, role: { select: { displayName: true } } } } },
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

// JSON Database Backup Export
router.get('/backup', authenticate, requirePermission('settings.view'), async (req, res, next) => {
  try {
    const [school, sessions, classes, studentsCount, teachersCount, invoicesCount] = await Promise.all([
      prisma.school.findFirst(),
      prisma.academicSession.findMany(),
      prisma.schoolClass.findMany({ include: { sections: true } }),
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.feeInvoice.count(),
    ]);
    await logAudit({ userId: req.user!.id, action: 'EXPORT', module: 'SETTINGS', details: 'Generated system backup snapshot' });
    res.json({
      exportedAt: new Date().toISOString(),
      school,
      counts: { studentsCount, teachersCount, invoicesCount },
      sessions,
      classes,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

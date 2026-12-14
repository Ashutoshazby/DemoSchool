import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { logAudit } from '../middleware/audit';

const router = Router();

router.get('/overview', authenticate, requirePermission('transport.view'), async (_req, res, next) => {
  try {
    const [vehicles, drivers, routes, allocations] = await Promise.all([
      prisma.vehicle.findMany({ include: { driver: true, routes: true } }),
      prisma.driver.findMany({ include: { vehicles: true } }),
      prisma.route.findMany({
        include: {
          vehicle: { include: { driver: true } },
          _count: { select: { allocations: true } },
        },
      }),
      prisma.transportAllocation.findMany({
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              admissionNumber: true,
              schoolClass: { select: { name: true } },
              section: { select: { name: true } },
            },
          },
          route: { select: { id: true, routeName: true, routeCode: true, vehicle: { select: { registrationNumber: true, capacity: true } } } },
        },
      }),
    ]);
    res.json({ vehicles, drivers, routes, allocations });
  } catch (err) {
    next(err);
  }
});

router.post('/drivers', authenticate, requirePermission('transport.create'), async (req, res, next) => {
  try {
    const driver = await prisma.driver.create({
      data: {
        name: req.body.name,
        phone: req.body.phone,
        licenseNumber: req.body.licenseNumber,
        licenseExpiry: new Date(req.body.licenseExpiry),
        address: req.body.address,
        experienceYrs: Number(req.body.experienceYrs || 2),
      },
    });
    res.status(201).json({ driver });
  } catch (err) {
    next(err);
  }
});

router.post('/vehicles', authenticate, requirePermission('transport.create'), async (req, res, next) => {
  try {
    const vehicle = await prisma.vehicle.create({
      data: {
        registrationNumber: req.body.registrationNumber,
        model: req.body.model,
        capacity: Number(req.body.capacity),
        driverId: req.body.driverId || null,
        insuranceExpiry: req.body.insuranceExpiry ? new Date(req.body.insuranceExpiry) : null,
        fitnessExpiry: req.body.fitnessExpiry ? new Date(req.body.fitnessExpiry) : null,
      },
    });
    res.status(201).json({ vehicle });
  } catch (err) {
    next(err);
  }
});

router.post('/routes', authenticate, requirePermission('transport.create'), async (req, res, next) => {
  try {
    const route = await prisma.route.create({
      data: {
        routeName: req.body.routeName,
        routeCode: req.body.routeCode,
        vehicleId: req.body.vehicleId || null,
        startPoint: req.body.startPoint,
        endPoint: req.body.endPoint || 'Demo School Campus',
        monthlyFee: Number(req.body.monthlyFee),
        stopsJson: JSON.stringify(req.body.stops || []),
      },
    });
    res.status(201).json({ route });
  } catch (err) {
    next(err);
  }
});

router.post('/allocations', authenticate, requirePermission('transport.create'), async (req, res, next) => {
  try {
    const route = await prisma.route.findUnique({
      where: { id: req.body.routeId },
      include: { vehicle: true, _count: { select: { allocations: true } } },
    });
    if (!route) return res.status(404).json({ error: 'Route not found' });
    if (route.vehicle && route._count.allocations >= route.vehicle.capacity) {
      return res.status(400).json({ error: `Vehicle capacity (${route.vehicle.capacity}) reached on this route` });
    }

    const allocation = await prisma.transportAllocation.upsert({
      where: { studentId: req.body.studentId },
      update: { routeId: route.id, stopName: req.body.stopName, monthlyFee: route.monthlyFee, status: 'ACTIVE' },
      create: { studentId: req.body.studentId, routeId: route.id, stopName: req.body.stopName, monthlyFee: route.monthlyFee },
    });

    await logAudit({ userId: req.user!.id, action: 'CREATE', module: 'TRANSPORT', entityId: allocation.id, details: `Allocated student to ${route.routeName}` });
    res.status(201).json({ allocation });
  } catch (err) {
    next(err);
  }
});

router.delete('/allocations/:id', authenticate, requirePermission('transport.delete'), async (req, res, next) => {
  try {
    await prisma.transportAllocation.delete({ where: { id: req.params.id } });
    res.json({ message: 'Transport allocation removed' });
  } catch (err) {
    next(err);
  }
});

export default router;

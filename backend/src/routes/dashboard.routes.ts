import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/summary', authenticate, async (req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalStudents,
      totalTeachers,
      totalStaff,
      totalClasses,
      todayStudentAtt,
      todayPayments,
      monthPayments,
      pendingInvoices,
      totalExpensesAgg,
      upcomingEvents,
      newEnquiries,
      teachersOnLeave,
      staffOnLeave,
      classesWithCounts,
      recentActivities,
      pendingLeaves,
      pendingExpenses,
      pendingAdmissions,
      notifications,
      lowStockItems,
    ] = await Promise.all([
      prisma.student.count({ where: { status: 'ACTIVE' } }),
      prisma.teacher.count(),
      prisma.staff.count(),
      prisma.schoolClass.count(),
      prisma.attendance.findMany({
        where: { targetType: 'STUDENT', date: { gte: today, lt: tomorrow } },
        select: { status: true },
      }),
      prisma.feePayment.aggregate({
        where: { isRefund: false, paymentDate: { gte: today, lt: tomorrow } },
        _sum: { amount: true },
      }),
      prisma.feePayment.aggregate({
        where: { isRefund: false, paymentDate: { gte: monthStart } },
        _sum: { amount: true },
      }),
      prisma.feeInvoice.findMany({
        where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] } },
        select: { totalAmount: true, paidAmount: true },
      }),
      prisma.expense.aggregate({
        where: { status: { in: ['APPROVED', 'PAID'] } },
        _sum: { amount: true },
      }),
      prisma.holiday.findMany({
        where: { date: { gte: today } },
        orderBy: { date: 'asc' },
        take: 5,
      }),
      prisma.admission.count({ where: { status: { in: ['ENQUIRY', 'APPLIED', 'UNDER_REVIEW'] } } }),
      prisma.teacher.count({ where: { status: 'ON_LEAVE' } }),
      prisma.staff.count({ where: { status: 'ON_LEAVE' } }),
      prisma.schoolClass.findMany({
        orderBy: { numericOrder: 'asc' },
        select: {
          name: true,
          _count: { select: { students: true } },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        include: { user: { select: { fullName: true, role: { select: { displayName: true } } } } },
      }),
      prisma.leaveApplication.count({ where: { status: 'PENDING' } }),
      prisma.expense.count({ where: { status: 'PENDING' } }),
      prisma.admission.count({ where: { status: { in: ['APPLIED', 'UNDER_REVIEW'] } } }),
      prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      prisma.inventoryItem.findMany({
        select: { id: true, name: true, quantity: true, minStock: true },
      }),
    ]);

    const presentToday = todayStudentAtt.filter((a) => a.status === 'PRESENT' || a.status === 'LATE').length;
    const todayAttendancePercent =
      todayStudentAtt.length > 0 ? Math.round((presentToday / todayStudentAtt.length) * 100) : 0;

    const pendingFeesAmount = pendingInvoices.reduce((acc, i) => acc + Math.max(0, i.totalAmount - i.paidAmount), 0);

    // Build 6-month Fee Collection vs Expenses chart data
    const allPayments = await prisma.feePayment.findMany({
      where: { isRefund: false },
      select: { amount: true, paymentDate: true },
    });
    const allExpenses = await prisma.expense.findMany({
      where: { status: { in: ['APPROVED', 'PAID'] } },
      select: { amount: true, expenseDate: true },
    });

    const monthlyMap = new Map<string, { month: string; feeCollection: number; expenses: number; sortKey: number }>();
    for (let m = 5; m >= 0; m--) {
      const dt = new Date(today.getFullYear(), today.getMonth() - m, 1);
      const label = dt.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const key = `${dt.getFullYear()}-${dt.getMonth()}`;
      monthlyMap.set(key, { month: label, feeCollection: 0, expenses: 0, sortKey: dt.getTime() });
    }
    for (const p of allPayments) {
      const d = new Date(p.paymentDate);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (monthlyMap.has(key)) monthlyMap.get(key)!.feeCollection += p.amount;
    }
    for (const e of allExpenses) {
      const d = new Date(e.expenseDate);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (monthlyMap.has(key)) monthlyMap.get(key)!.expenses += e.amount;
    }
    const financialTrend = Array.from(monthlyMap.values()).sort((a, b) => a.sortKey - b.sortKey);

    // Attendance trend for last 7 days
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentAtt = await prisma.attendance.findMany({
      where: { targetType: 'STUDENT', date: { gte: sevenDaysAgo } },
      select: { date: true, status: true },
    });
    const attByDay = new Map<string, { date: string; present: number; absent: number; late: number; total: number }>();
    for (const r of recentAtt) {
      const k = new Date(r.date).toISOString().slice(0, 10);
      if (!attByDay.has(k)) {
        attByDay.set(k, {
          date: new Date(r.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          present: 0,
          absent: 0,
          late: 0,
          total: 0,
        });
      }
      const bucket = attByDay.get(k)!;
      bucket.total++;
      if (r.status === 'PRESENT') bucket.present++;
      else if (r.status === 'LATE') bucket.late++;
      else bucket.absent++;
    }
    const attendanceTrend = Array.from(attByDay.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => ({
        date: v.date,
        rate: v.total ? Math.round(((v.present + v.late) / v.total) * 100) : 0,
        present: v.present,
        absent: v.absent,
      }));

    // Admission stats by status
    const admissionsAll = await prisma.admission.findMany({ select: { status: true } });
    const admCounts: Record<string, number> = {};
    for (const a of admissionsAll) admCounts[a.status] = (admCounts[a.status] || 0) + 1;
    const admissionStats = Object.entries(admCounts).map(([status, count]) => ({ status, count }));

    res.json({
      kpis: {
        totalStudents,
        totalTeachers,
        totalStaff,
        totalClasses,
        todayAttendancePercent,
        todayAttendanceCount: `${presentToday}/${todayStudentAtt.length}`,
        feeCollectionToday: todayPayments._sum.amount || 0,
        monthlyFeeCollection: monthPayments._sum.amount || 0,
        pendingFees: pendingFeesAmount,
        totalExpenses: totalExpensesAgg._sum.amount || 0,
        upcomingEventsCount: upcomingEvents.length,
        newAdmissionEnquiries: newEnquiries,
        staffOnLeave: teachersOnLeave + staffOnLeave,
      },
      charts: {
        financialTrend,
        attendanceTrend,
        classDistribution: classesWithCounts.map((c) => ({ name: c.name, students: c._count.students })),
        admissionStats,
      },
      upcomingEvents,
      recentActivities,
      pendingApprovals: {
        leaveRequests: pendingLeaves,
        expenseApprovals: pendingExpenses,
        admissionReviews: pendingAdmissions,
        lowStockAlerts: lowStockItems.filter((i) => i.quantity <= i.minStock).length,
      },
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

import { Router } from 'express';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { toCsv } from '../utils/csv';

const router = Router();

router.get('/:type', authenticate, requirePermission('reports.view'), async (req, res, next) => {
  try {
    const { type } = req.params;
    const { classId, fromDate, toDate, format } = req.query as Record<string, string>;

    let headers: string[] = [];
    let rows: any[][] = [];
    let title = 'Report';

    const dateFilter: any = {};
    if (fromDate) dateFilter.gte = new Date(fromDate);
    if (toDate) dateFilter.lte = new Date(toDate);

    switch (type) {
      case 'student-admissions': {
        title = 'Student Admission Report';
        const data = await prisma.admission.findMany({ orderBy: { createdAt: 'desc' } });
        headers = ['Application No', 'Applicant', 'Applying Class', 'Parent', 'Phone', 'Status', 'Docs Verified', 'Date'];
        rows = data.map((a) => [
          a.applicationNo, a.applicantName, a.applyingForClass, a.parentName, a.parentPhone, a.status,
          a.documentsVerified ? 'Yes' : 'No', a.createdAt.toISOString().slice(0, 10),
        ]);
        break;
      }
      case 'student-attendance':
      case 'class-attendance': {
        title = type === 'class-attendance' ? 'Class-wise Attendance Report' : 'Student Attendance Report';
        const where: any = { targetType: 'STUDENT' };
        if (classId) where.classId = classId;
        if (fromDate || toDate) where.date = dateFilter;
        const att = await prisma.attendance.findMany({
          where,
          take: 500,
          orderBy: { date: 'desc' },
          include: { student: { include: { schoolClass: true, section: true } } },
        });
        headers = ['Date', 'Admission No', 'Student', 'Class', 'Status', 'Remarks'];
        rows = att.map((r) => [
          r.date.toISOString().slice(0, 10),
          r.student?.admissionNumber || '',
          r.student ? `${r.student.firstName} ${r.student.lastName}` : '',
          r.student ? `${r.student.schoolClass.name}-${r.student.section.name}` : '',
          r.status,
          r.remarks || '',
        ]);
        break;
      }
      case 'fee-collection': {
        title = 'Fee Collection Report';
        const where: any = { isRefund: false };
        if (fromDate || toDate) where.paymentDate = dateFilter;
        const payments = await prisma.feePayment.findMany({
          where,
          orderBy: { paymentDate: 'desc' },
          take: 500,
          include: { student: { include: { schoolClass: true } }, invoice: true },
        });
        headers = ['Receipt No', 'Date', 'Admission No', 'Student', 'Class', 'Period', 'Mode', 'Amount'];
        rows = payments.map((p) => [
          p.receiptNumber, p.paymentDate.toISOString().slice(0, 10), p.student.admissionNumber,
          `${p.student.firstName} ${p.student.lastName}`, p.student.schoolClass.name, p.invoice.billingPeriod, p.paymentMode, p.amount,
        ]);
        break;
      }
      case 'pending-fees': {
        title = 'Pending Fees & Defaulters Report';
        const invs = await prisma.feeInvoice.findMany({
          where: { status: { in: ['PENDING', 'PARTIAL', 'OVERDUE'] }, ...(classId ? { student: { classId } } : {}) },
          include: { student: { include: { schoolClass: true, section: true } } },
          take: 500,
        });
        headers = ['Invoice No', 'Admission No', 'Student', 'Class', 'Period', 'Total', 'Paid', 'Balance', 'Status'];
        rows = invs.map((i) => [
          i.invoiceNumber, i.student.admissionNumber, `${i.student.firstName} ${i.student.lastName}`,
          `${i.student.schoolClass.name}-${i.student.section.name}`, i.billingPeriod, i.totalAmount, i.paidAmount,
          Math.max(0, i.totalAmount - i.paidAmount), i.status,
        ]);
        break;
      }
      case 'income-expense':
      case 'monthly-financial': {
        title = 'Income & Expense Statement';
        const [payments, expenses, payrolls] = await Promise.all([
          prisma.feePayment.aggregate({ where: { isRefund: false }, _sum: { amount: true } }),
          prisma.expense.findMany({ orderBy: { expenseDate: 'desc' } }),
          prisma.payroll.aggregate({ where: { status: 'PAID' }, _sum: { netSalary: true } }),
        ]);
        const feeIncome = payments._sum.amount || 0;
        const expSum = expenses.reduce((s, e) => s + e.amount, 0);
        const paySum = payrolls._sum.netSalary || 0;
        headers = ['Category', 'Type', 'Description', 'Amount'];
        rows = [
          ['Fee Collections', 'INCOME', 'Total student fee payments collected', feeIncome],
          ['Staff & Faculty Payroll', 'EXPENSE', 'Total disbursed net salaries', paySum],
          ...expenses.map((e) => [e.category, 'EXPENSE', e.title, e.amount]),
          ['NET SURPLUS / DEFICIT', 'SUMMARY', 'Income minus Expenses & Payroll', feeIncome - expSum - paySum],
        ];
        break;
      }
      case 'salary':
      case 'payroll': {
        title = 'Salary & Payroll Report';
        const pays = await prisma.payroll.findMany({
          include: { teacher: true, staff: true },
          orderBy: [{ year: 'desc' }, { month: 'desc' }],
        });
        headers = ['Slip No', 'Month/Year', 'Employee', 'Type', 'Basic', 'Allowances', 'Deductions', 'Net Salary', 'Status'];
        rows = pays.map((p) => {
          const emp = p.teacher || p.staff;
          return [
            p.slipNumber, `${p.month}/${p.year}`, emp ? `${emp.firstName} ${emp.lastName}` : '',
            p.employeeType, p.basicSalary, p.totalAllowances, p.pfDeduction + p.leaveDeduction + p.otherDeductions, p.netSalary, p.status,
          ];
        });
        break;
      }
      case 'exam-results':
      case 'student-performance': {
        title = 'Examination Results & Student Performance Report';
        const cards = await prisma.reportCard.findMany({
          include: { exam: true, student: { include: { schoolClass: true, section: true } } },
          orderBy: { percentage: 'desc' },
        });
        headers = ['Exam', 'Admission No', 'Student', 'Class', 'Obtained', 'Max', 'Percentage', 'Grade', 'Rank', 'Result'];
        rows = cards.map((c) => [
          c.exam.name, c.student.admissionNumber, `${c.student.firstName} ${c.student.lastName}`,
          `${c.student.schoolClass.name}-${c.student.section.name}`, c.totalObtained, c.totalMaxMarks,
          `${c.percentage}%`, c.overallGrade, c.rankInClass || '', c.resultStatus,
        ]);
        break;
      }
      case 'staff-attendance': {
        title = 'Staff & Teacher Attendance Report';
        const att = await prisma.attendance.findMany({
          where: { targetType: { in: ['TEACHER', 'STAFF'] } },
          orderBy: { date: 'desc' },
          take: 300,
          include: { teacher: true, staff: true },
        });
        headers = ['Date', 'Type', 'Employee ID', 'Name', 'Department', 'Status'];
        rows = att.map((a) => {
          const emp = a.teacher || a.staff;
          return [a.date.toISOString().slice(0, 10), a.targetType, emp?.employeeId || '', emp ? `${emp.firstName} ${emp.lastName}` : '', emp?.department || '', a.status];
        });
        break;
      }
      case 'library-inventory': {
        title = 'Library Book Inventory Report';
        const books = await prisma.libraryBook.findMany({ orderBy: { title: 'asc' } });
        headers = ['ISBN', 'Title', 'Author', 'Category', 'Shelf', 'Total Copies', 'Available', 'Price'];
        rows = books.map((b) => [b.isbn, b.title, b.author, b.category, b.shelfLocation || '', b.totalCopies, b.availableCopies, b.price]);
        break;
      }
      case 'transport-allocation': {
        title = 'Transport Allocation Report';
        const allocs = await prisma.transportAllocation.findMany({
          include: { student: { include: { schoolClass: true, section: true } }, route: { include: { vehicle: true } } },
        });
        headers = ['Admission No', 'Student', 'Class', 'Route', 'Vehicle', 'Stop', 'Monthly Fee'];
        rows = allocs.map((a) => [
          a.student.admissionNumber, `${a.student.firstName} ${a.student.lastName}`,
          `${a.student.schoolClass.name}-${a.student.section.name}`, a.route.routeName,
          a.route.vehicle?.registrationNumber || '', a.stopName, a.monthlyFee,
        ]);
        break;
      }
      default:
        return res.status(400).json({ error: 'Unknown report type' });
    }

    if (format === 'csv') {
      const csv = toCsv(headers, rows);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${type}-report.csv"`);
      return res.send(csv);
    }

    res.json({ title, type, headers, rows, totalRows: rows.length });
  } catch (err) {
    next(err);
  }
});

export default router;

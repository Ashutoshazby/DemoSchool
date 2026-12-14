import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import {
  ALL_MODULES,
  ALL_ROLES,
  DEFAULT_ROLE_PERMISSIONS,
  ROLE_DISPLAY_NAMES,
  RoleName,
} from '../src/config/permissions';

const prisma = new PrismaClient();

const FIRST_NAMES_M = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan',
  'Krishna', 'Ishaan', 'Shaurya', 'Atharv', 'Kabir', 'Rohan', 'Dev', 'Karan',
  'Pranav', 'Nikhil', 'Siddharth', 'Manav', 'Yash', 'Harsh', 'Dhruv', 'Nitin',
];
const FIRST_NAMES_F = [
  'Diya', 'Ananya', 'Aadhya', 'Pari', 'Myra', 'Saanvi', 'Ira', 'Anika',
  'Navya', 'Riya', 'Kavya', 'Meera', 'Nandini', 'Shruti', 'Pooja', 'Sneha',
  'Tara', 'Zoya', 'Nisha', 'Aditi', 'Kriti', 'Tanvi', 'Avni', 'Ishita',
];
const LAST_NAMES = [
  'Patel', 'Sharma', 'Verma', 'Gupta', 'Singh', 'Nair', 'Iyer', 'Reddy',
  'Kumar', 'Joshi', 'Mehta', 'Kulkarni', 'Das', 'Bose', 'Malhotra', 'Chopra',
  'Kapoor', 'Rao', 'Mishra', 'Tiwari', 'Chauhan', 'Bhatia', 'Saxena', 'Desai',
];

const CITIES = ['Bengaluru', 'Bengaluru', 'Bengaluru', 'Whitefield', 'Indiranagar', 'Koramangala'];

function pick<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

function dateOffset(days: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d;
}

async function main() {
  console.log('🌱 Seeding Demo School ERP database...');

  // Clear existing data in reverse dependency order for clean idempotency
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.parentTeacherMessage.deleteMany(),
    prisma.document.deleteMany(),
    prisma.publicContent.deleteMany(),
    prisma.admission.deleteMany(),
    prisma.transportAllocation.deleteMany(),
    prisma.route.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.driver.deleteMany(),
    prisma.bookTransaction.deleteMany(),
    prisma.libraryBook.deleteMany(),
    prisma.inventoryTransaction.deleteMany(),
    prisma.inventoryItem.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.vendor.deleteMany(),
    prisma.payroll.deleteMany(),
    prisma.salaryStructure.deleteMany(),
    prisma.leaveApplication.deleteMany(),
    prisma.submission.deleteMany(),
    prisma.assignment.deleteMany(),
    prisma.notice.deleteMany(),
    prisma.reportCard.deleteMany(),
    prisma.mark.deleteMany(),
    prisma.examSchedule.deleteMany(),
    prisma.examination.deleteMany(),
    prisma.feePayment.deleteMany(),
    prisma.feeInvoiceItem.deleteMany(),
    prisma.feeInvoice.deleteMany(),
    prisma.studentDiscount.deleteMany(),
    prisma.discount.deleteMany(),
    prisma.feeStructure.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.timetable.deleteMany(),
    prisma.holiday.deleteMany(),
    prisma.classSubject.deleteMany(),
    prisma.studentParent.deleteMany(),
    prisma.student.deleteMany(),
    prisma.parent.deleteMany(),
    prisma.section.deleteMany(),
    prisma.schoolClass.deleteMany(),
    prisma.subject.deleteMany(),
    prisma.teacher.deleteMany(),
    prisma.staff.deleteMany(),
    prisma.academicSession.deleteMany(),
    prisma.userSession.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.user.deleteMany(),
    prisma.rolePermission.deleteMany(),
    prisma.permission.deleteMany(),
    prisma.role.deleteMany(),
    prisma.school.deleteMany(),
  ]);

  const demoPassHash = await bcrypt.hash('Demo@123', 10);

  // 1. School
  const school = await prisma.school.create({
    data: {
      name: 'Demo School',
      code: 'DEMO-01',
      tagline: 'Inspiring Excellence, Shaping Global Citizens',
      address: '42 Knowledge Park Avenue, Sector 7, HSR Layout',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560102',
      country: 'India',
      phone: '+91 80 4123 8900',
      email: 'info@demoschool.edu',
      website: 'https://www.demoschool.edu',
      establishedYear: 1998,
      affiliationBoard: 'CBSE',
      affiliationNumber: 'CBSE/KA/2026/104289',
      principalName: 'Dr. Ananya Sharma',
      currencySymbol: '₹',
      gradingConfig: JSON.stringify([
        { grade: 'A+', minPercent: 90, maxPercent: 100, remark: 'Outstanding' },
        { grade: 'A', minPercent: 80, maxPercent: 89.99, remark: 'Excellent' },
        { grade: 'B+', minPercent: 70, maxPercent: 79.99, remark: 'Very Good' },
        { grade: 'B', minPercent: 60, maxPercent: 69.99, remark: 'Good' },
        { grade: 'C', minPercent: 50, maxPercent: 59.99, remark: 'Satisfactory' },
        { grade: 'D', minPercent: 35, maxPercent: 49.99, remark: 'Pass' },
        { grade: 'F', minPercent: 0, maxPercent: 34.99, remark: 'Needs Improvement' },
      ]),
      attendanceSettings: JSON.stringify({
        schoolStartTime: '08:15',
        lateCutoffTime: '08:30',
        notifyParentOnAbsent: true,
        minRequiredPercent: 75,
      }),
      feeSettings: JSON.stringify({
        graceDays: 10,
        lateFinePerDay: 25,
        maxLateFine: 500,
        receiptPrefix: 'RCPT-2026',
        invoicePrefix: 'INV-2026',
      }),
      notificationSettings: JSON.stringify({
        emailEnabled: true,
        smsEnabled: true,
        inAppEnabled: true,
      }),
    },
  });

  // 2. Permissions & Roles
  const actions = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
  const permissionRecords: { id: string; code: string }[] = [];
  for (const mod of ALL_MODULES) {
    for (const act of actions) {
      const code = `${mod}.${act}`;
      const p = await prisma.permission.create({
        data: {
          module: mod,
          action: act,
          code,
          description: `Can ${act} in ${mod}`,
        },
      });
      permissionRecords.push({ id: p.id, code: p.code });
    }
  }
  const permByCode = new Map(permissionRecords.map((p) => [p.code, p.id]));

  const roleMap = new Map<RoleName, string>();
  for (const rName of ALL_ROLES) {
    const role = await prisma.role.create({
      data: {
        name: rName,
        displayName: ROLE_DISPLAY_NAMES[rName],
        description: `${ROLE_DISPLAY_NAMES[rName]} role permissions`,
        isSystem: true,
      },
    });
    roleMap.set(rName, role.id);

    const allowed = DEFAULT_ROLE_PERMISSIONS[rName];
    if (allowed.includes('*')) {
      await prisma.rolePermission.createMany({
        data: permissionRecords.map((p) => ({ roleId: role.id, permissionId: p.id })),
      });
    } else {
      const validIds = allowed.map((code) => permByCode.get(code)).filter(Boolean) as string[];
      await prisma.rolePermission.createMany({
        data: validIds.map((pid) => ({ roleId: role.id, permissionId: pid })),
      });
    }
  }

  // 3. Academic Sessions
  await prisma.academicSession.create({
    data: {
      schoolId: school.id,
      name: '2025-2026',
      startDate: new Date('2025-04-01'),
      endDate: new Date('2026-03-31'),
      isCurrent: false,
    },
  });
  const currentSession = await prisma.academicSession.create({
    data: {
      schoolId: school.id,
      name: '2026-2027',
      startDate: new Date('2026-04-01'),
      endDate: new Date('2027-03-31'),
      isCurrent: true,
    },
  });

  // 4. Core Role Users
  const createRoleUser = async (opts: {
    role: RoleName;
    email: string;
    username: string;
    fullName: string;
    phone: string;
  }) => {
    return prisma.user.create({
      data: {
        schoolId: school.id,
        roleId: roleMap.get(opts.role)!,
        email: opts.email,
        username: opts.username,
        passwordHash: demoPassHash,
        fullName: opts.fullName,
        phone: opts.phone,
        isActive: true,
      },
    });
  };

  const superAdminUser = await createRoleUser({
    role: 'SUPER_ADMIN',
    email: 'superadmin@demoschool.edu',
    username: 'superadmin',
    fullName: 'Vikramaditya Rao',
    phone: '+91 98450 10001',
  });
  await createRoleUser({
    role: 'SCHOOL_ADMIN',
    email: 'admin@demoschool.edu',
    username: 'admin',
    fullName: 'Suresh Menon',
    phone: '+91 98450 10002',
  });
  await createRoleUser({
    role: 'PRINCIPAL',
    email: 'principal@demoschool.edu',
    username: 'principal',
    fullName: 'Dr. Ananya Sharma',
    phone: '+91 98450 10003',
  });
  const teacherDemoUser = await createRoleUser({
    role: 'TEACHER',
    email: 'teacher@demoschool.edu',
    username: 'teacher',
    fullName: 'Rajesh Kumar',
    phone: '+91 98450 10004',
  });
  const accountantUser = await createRoleUser({
    role: 'ACCOUNTANT',
    email: 'accountant@demoschool.edu',
    username: 'accountant',
    fullName: 'Meera Nair',
    phone: '+91 98450 10005',
  });
  const receptionistUser = await createRoleUser({
    role: 'RECEPTIONIST',
    email: 'receptionist@demoschool.edu',
    username: 'receptionist',
    fullName: 'Priya Verma',
    phone: '+91 98450 10006',
  });
  const librarianUser = await createRoleUser({
    role: 'LIBRARIAN',
    email: 'librarian@demoschool.edu',
    username: 'librarian',
    fullName: 'Arvind Joshi',
    phone: '+91 98450 10007',
  });
  const transportUser = await createRoleUser({
    role: 'TRANSPORT_MANAGER',
    email: 'transport@demoschool.edu',
    username: 'transport',
    fullName: 'Vikram Singh',
    phone: '+91 98450 10008',
  });
  const studentDemoUser = await createRoleUser({
    role: 'STUDENT',
    email: 'student@demoschool.edu',
    username: 'student',
    fullName: 'Aarav Patel',
    phone: '+91 98450 20001',
  });
  const parentDemoUser = await createRoleUser({
    role: 'PARENT',
    email: 'parent@demoschool.edu',
    username: 'parent',
    fullName: 'Sanjay Patel',
    phone: '+91 98450 30001',
  });

  // 5. Teachers (34 teachers!)
  const departments = ['Mathematics', 'Science', 'English', 'Social Studies', 'Computer Science', 'Languages', 'Arts & Sports'];
  const qualifications = ['M.Sc., B.Ed.', 'M.A., B.Ed.', 'M.Tech., B.Ed.', 'Ph.D., M.Ed.', 'M.Com., B.Ed.', 'B.P.Ed., M.P.Ed.'];
  const teachers: { id: string; firstName: string; lastName: string; department: string }[] = [];

  for (let i = 0; i < 34; i++) {
    const isFirst = i === 0;
    const isFemale = i % 2 === 1;
    const firstName = isFirst ? 'Rajesh' : pick(isFemale ? FIRST_NAMES_F : FIRST_NAMES_M, i * 3);
    const lastName = isFirst ? 'Kumar' : pick(LAST_NAMES, i * 5 + 2);
    const empId = `EMP-T-${String(i + 1).padStart(3, '0')}`;
    const dept = pick(departments, i);

    const t = await prisma.teacher.create({
      data: {
        userId: isFirst ? teacherDemoUser.id : null,
        employeeId: empId,
        firstName,
        lastName,
        gender: isFemale ? 'Female' : 'Male',
        dateOfBirth: new Date(1980 + (i % 15), i % 12, (i % 25) + 1),
        phone: `+91 98451 ${String(10000 + i * 17).slice(0, 5)}`,
        email: isFirst ? 'teacher@demoschool.edu' : `${firstName.toLowerCase()}.${lastName.toLowerCase()}${i}@demoschool.edu`,
        address: `${12 + i} Teachers Colony, HSR Layout, Bengaluru`,
        qualification: pick(qualifications, i),
        experienceYears: 3 + (i % 18),
        department: dept,
        designation: i < 5 ? 'Senior PGT' : i < 18 ? 'TGT' : 'PRT',
        joiningDate: new Date(2015 + (i % 10), (i * 2) % 12, 10),
        status: i === 32 ? 'ON_LEAVE' : 'ACTIVE',
      },
    });
    teachers.push({ id: t.id, firstName, lastName, department: dept });

    // Salary structure for each teacher
    const basic = 32000 + (i % 6) * 5000;
    await prisma.salaryStructure.create({
      data: {
        employeeType: 'TEACHER',
        teacherId: t.id,
        basicSalary: basic,
        hraAllowance: Math.round(basic * 0.25),
        daAllowance: Math.round(basic * 0.15),
        transportAllow: 2500,
        otherAllowance: 1500,
        pfPercent: 12,
        taxDeduction: basic >= 45000 ? 1800 : 500,
        otherDeduction: 200,
        bankName: 'HDFC Bank',
        accountNumber: `50100044${String(1000 + i)}`,
        ifscCode: 'HDFC0001234',
      },
    });
  }

  // 6. Non-Teaching Staff (14 staff members!)
  const staffRoles = [
    { dept: 'Accounts', desig: 'Senior Accountant', fn: 'Meera', ln: 'Nair', uid: accountantUser.id, email: 'accountant@demoschool.edu' },
    { dept: 'Reception', desig: 'Front Desk Executive', fn: 'Priya', ln: 'Verma', uid: receptionistUser.id, email: 'receptionist@demoschool.edu' },
    { dept: 'Library', desig: 'Chief Librarian', fn: 'Arvind', ln: 'Joshi', uid: librarianUser.id, email: 'librarian@demoschool.edu' },
    { dept: 'Transport', desig: 'Transport Manager', fn: 'Vikram', ln: 'Singh', uid: transportUser.id, email: 'transport@demoschool.edu' },
    { dept: 'IT', desig: 'System Administrator', fn: 'Karthik', ln: 'Rao', uid: null, email: 'karthik.it@demoschool.edu' },
    { dept: 'Administration', desig: 'Office Superintendent', fn: 'Ramesh', ln: 'Kulkarni', uid: null, email: 'ramesh.admin@demoschool.edu' },
    { dept: 'Accounts', desig: 'Fee Clerk', fn: 'Sunita', ln: 'Desai', uid: null, email: 'sunita.acc@demoschool.edu' },
    { dept: 'Lab', desig: 'Science Lab Assistant', fn: 'Deepak', ln: 'Mishra', uid: null, email: 'deepak.lab@demoschool.edu' },
    { dept: 'Lab', desig: 'Computer Lab Assistant', fn: 'Anjali', ln: 'Bose', uid: null, email: 'anjali.lab@demoschool.edu' },
    { dept: 'Medical', desig: 'School Nurse', fn: 'Lakshmi', ln: 'Iyer', uid: null, email: 'lakshmi.med@demoschool.edu' },
    { dept: 'Maintenance', desig: 'Facility Supervisor', fn: 'Manoj', ln: 'Tiwari', uid: null, email: 'manoj.maint@demoschool.edu' },
    { dept: 'Security', desig: 'Chief Security Officer', fn: 'Baldev', ln: 'Chauhan', uid: null, email: 'baldev.sec@demoschool.edu' },
    { dept: 'Library', desig: 'Assistant Librarian', fn: 'Kavita', ln: 'Saxena', uid: null, email: 'kavita.lib@demoschool.edu' },
    { dept: 'Reception', desig: 'Admission Counselor', fn: 'Neha', ln: 'Kapoor', uid: null, email: 'neha.adm@demoschool.edu' },
  ];

  const staffList: { id: string; firstName: string; lastName: string }[] = [];
  for (let i = 0; i < staffRoles.length; i++) {
    const s = staffRoles[i];
    const st = await prisma.staff.create({
      data: {
        userId: s.uid,
        employeeId: `EMP-S-${String(i + 1).padStart(3, '0')}`,
        firstName: s.fn,
        lastName: s.ln,
        gender: i % 2 === 0 ? 'Female' : 'Male',
        phone: `+91 98452 ${String(20000 + i * 29)}`,
        email: s.email,
        address: `Sector ${1 + (i % 7)}, HSR Layout, Bengaluru`,
        qualification: i < 5 ? 'Graduate / PG Diploma' : 'Diploma / Higher Secondary',
        experienceYears: 4 + (i % 12),
        department: s.dept,
        designation: s.desig,
        joiningDate: new Date(2017 + (i % 8), i % 12, 15),
        status: i === 12 ? 'ON_LEAVE' : 'ACTIVE',
      },
    });
    staffList.push({ id: st.id, firstName: s.fn, lastName: s.ln });

    const basic = 20000 + (i % 5) * 3500;
    await prisma.salaryStructure.create({
      data: {
        employeeType: 'STAFF',
        staffId: st.id,
        basicSalary: basic,
        hraAllowance: Math.round(basic * 0.2),
        daAllowance: Math.round(basic * 0.1),
        transportAllow: 1500,
        otherAllowance: 1000,
        pfPercent: 12,
        taxDeduction: basic >= 30000 ? 600 : 0,
        otherDeduction: 100,
        bankName: 'ICICI Bank',
        accountNumber: `00410099${String(1000 + i)}`,
        ifscCode: 'ICIC0000041',
      },
    });
  }

  // 7. Subjects
  const subjectDefs = [
    { code: 'ENG', name: 'English', category: 'CORE' },
    { code: 'MAT', name: 'Mathematics', category: 'CORE' },
    { code: 'SCI', name: 'Science', category: 'CORE' },
    { code: 'SST', name: 'Social Studies', category: 'CORE' },
    { code: 'HIN', name: 'Hindi', category: 'CORE' },
    { code: 'CSC', name: 'Computer Science', category: 'ELECTIVE' },
    { code: 'PHY', name: 'Physics', category: 'CORE' },
    { code: 'CHM', name: 'Chemistry', category: 'CORE' },
    { code: 'BIO', name: 'Biology', category: 'CORE' },
    { code: 'PED', name: 'Physical Education', category: 'CO_CURRICULAR' },
    { code: 'ART', name: 'Art & Design', category: 'CO_CURRICULAR' },
  ];
  const subjects: { id: string; code: string; name: string }[] = [];
  for (const sd of subjectDefs) {
    const sub = await prisma.subject.create({ data: sd });
    subjects.push(sub);
  }
  const subByCode = new Map(subjects.map((s) => [s.code, s]));

  // 8. Classes & Sections
  const classNames = [
    'Nursery', 'KG', 'Class 1', 'Class 2', 'Class 3', 'Class 4',
    'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10',
    'Class 11', 'Class 12',
  ];
  const classes: { id: string; name: string; numericOrder: number }[] = [];
  const sections: { id: string; classId: string; className: string; name: string; roomNumber: string; classTeacherId: string }[] = [];

  let secCounter = 0;
  for (let idx = 0; idx < classNames.length; idx++) {
    const c = await prisma.schoolClass.create({
      data: {
        schoolId: school.id,
        name: classNames[idx],
        numericOrder: idx,
        description: `${classNames[idx]} academic curriculum`,
      },
    });
    classes.push(c);

    const secLetters = idx >= 5 && idx <= 11 ? ['A', 'B', 'C'] : ['A', 'B'];
    for (const sName of secLetters) {
      const assignedTeacher = teachers[secCounter % teachers.length];
      const room = `R-${100 + idx * 10 + secLetters.indexOf(sName) + 1}`;
      const sec = await prisma.section.create({
        data: {
          classId: c.id,
          name: sName,
          roomNumber: room,
          capacity: 35,
          classTeacherId: assignedTeacher.id,
        },
      });
      sections.push({
        id: sec.id,
        classId: c.id,
        className: c.name,
        name: sName,
        roomNumber: room,
        classTeacherId: assignedTeacher.id,
      });
      secCounter++;
    }
  }

  // ClassSubject & Timetable mappings (conflict-free!)
  const periods = [
    { no: 1, start: '08:30', end: '09:15' },
    { no: 2, start: '09:15', end: '10:00' },
    { no: 3, start: '10:15', end: '11:00' },
    { no: 4, start: '11:00', end: '11:45' },
    { no: 5, start: '12:15', end: '13:00' },
    { no: 6, start: '13:00', end: '13:45' },
  ];

  // Track used teacher slots to guarantee zero timetable conflicts
  const usedTeacherSlots = new Set<string>();

  for (let cIdx = 0; cIdx < classes.length; cIdx++) {
    const cls = classes[cIdx];
    const clsSubCodes =
      cIdx >= 12 ? ['ENG', 'MAT', 'PHY', 'CHM', 'CSC', 'PED'] :
      cIdx >= 2 ? ['ENG', 'MAT', 'SCI', 'SST', 'HIN', 'CSC'] :
      ['ENG', 'MAT', 'HIN', 'ART', 'PED'];

    for (let sIdx = 0; sIdx < clsSubCodes.length; sIdx++) {
      const sub = subByCode.get(clsSubCodes[sIdx])!;
      const teacher = teachers[(cIdx * 2 + sIdx) % teachers.length];
      await prisma.classSubject.create({
        data: {
          classId: cls.id,
          subjectId: sub.id,
          teacherId: teacher.id,
        },
      });
    }
  }

  // Populate full timetable for sections of Class 6, Class 8, Class 10, Class 12 (and sample for all)
  const timetableRows: any[] = [];
  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const sec = sections[sIdx];
    const clsOrder = classes.find((c) => c.id === sec.classId)!.numericOrder;
    const clsSubCodes =
      clsOrder >= 12 ? ['ENG', 'MAT', 'PHY', 'CHM', 'CSC', 'PED'] :
      clsOrder >= 2 ? ['ENG', 'MAT', 'SCI', 'SST', 'HIN', 'CSC'] :
      ['ENG', 'MAT', 'HIN', 'ART', 'PED'];

    for (let day = 1; day <= 6; day++) {
      for (let p = 0; p < periods.length; p++) {
        const subCode = clsSubCodes[(p + day + sIdx) % clsSubCodes.length];
        const sub = subByCode.get(subCode)!;
        // Find a conflict-free teacher
        let teacherIdx = (sIdx + p + day) % teachers.length;
        let attempts = 0;
        while (usedTeacherSlots.has(`${teachers[teacherIdx].id}-${day}-${periods[p].no}`) && attempts < teachers.length) {
          teacherIdx = (teacherIdx + 1) % teachers.length;
          attempts++;
        }
        if (attempts < teachers.length) {
          const tId = teachers[teacherIdx].id;
          usedTeacherSlots.add(`${tId}-${day}-${periods[p].no}`);
          timetableRows.push({
            sessionId: currentSession.id,
            classId: sec.classId,
            sectionId: sec.id,
            subjectId: sub.id,
            teacherId: tId,
            dayOfWeek: day,
            periodNo: periods[p].no,
            startTime: periods[p].start,
            endTime: periods[p].end,
            classroom: sec.roomNumber,
          });
        }
      }
    }
  }
  await prisma.timetable.createMany({ data: timetableRows });

  // 9. Holidays
  await prisma.holiday.createMany({
    data: [
      { sessionId: currentSession.id, title: 'Academic Session Inauguration', date: dateOffset(-45), type: 'EVENT', description: 'Welcome assembly for 2026-27' },
      { sessionId: currentSession.id, title: 'Independence Day', date: new Date('2026-08-15'), type: 'HOLIDAY', description: 'Flag hoisting at 8:00 AM' },
      { sessionId: currentSession.id, title: 'Teachers Day Celebration', date: new Date('2026-09-05'), type: 'EVENT', description: 'Cultural program by senior students' },
      { sessionId: currentSession.id, title: 'Gandhi Jayanti', date: new Date('2026-10-02'), type: 'HOLIDAY', description: 'National Holiday' },
      { sessionId: currentSession.id, title: 'Annual Sports Day', date: dateOffset(14), type: 'EVENT', description: 'Track & field events at Main Ground' },
      { sessionId: currentSession.id, title: 'Winter Break', date: new Date('2026-12-24'), endDate: new Date('2027-01-03'), type: 'VACATION', description: 'Winter vacation for all classes' },
    ],
  });

  // 10. Students (525 students across 35 sections -> ~15 students per section!) & Parents
  const demoParent = await prisma.parent.create({
    data: {
      userId: parentDemoUser.id,
      fullName: 'Sanjay Patel',
      relationship: 'Father',
      phone: '+91 98450 30001',
      alternatePhone: '+91 98450 30002',
      email: 'parent@demoschool.edu',
      occupation: 'Software Architect',
      annualIncome: '₹24,00,000',
      address: '108 Palm Meadows, HSR Layout Sector 2, Bengaluru',
    },
  });

  const class10A = sections.find((s) => s.className === 'Class 10' && s.name === 'A')!;
  const class6B = sections.find((s) => s.className === 'Class 6' && s.name === 'B')!;

  const createdStudents: { id: string; classId: string; sectionId: string; className: string; fullName: string }[] = [];
  let stuSeq = 1;

  // Create Demo Student 1: Aarav Patel (Class 10-A, linked to demo student & demo parent)
  const aarav = await prisma.student.create({
    data: {
      userId: studentDemoUser.id,
      admissionNumber: `ADM-2026-0001`,
      studentIdCode: `DS-2026-0001`,
      firstName: 'Aarav',
      lastName: 'Patel',
      gender: 'Male',
      dateOfBirth: new Date('2011-05-14'),
      bloodGroup: 'O+',
      email: 'student@demoschool.edu',
      phone: '+91 98450 20001',
      address: '108 Palm Meadows, HSR Layout Sector 2',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560102',
      emergencyName: 'Sanjay Patel',
      emergencyPhone: '+91 98450 30001',
      emergencyRel: 'Father',
      previousSchool: 'St. Xavier Junior Academy',
      previousGrade: 'Class 9 (94%)',
      sessionId: currentSession.id,
      classId: class10A.classId,
      sectionId: class10A.id,
      rollNumber: 1,
      status: 'ACTIVE',
    },
  });
  await prisma.studentParent.create({ data: { studentId: aarav.id, parentId: demoParent.id, isPrimary: true } });
  createdStudents.push({ id: aarav.id, classId: class10A.classId, sectionId: class10A.id, className: 'Class 10', fullName: 'Aarav Patel' });
  stuSeq++;

  // Create Demo Student 2: Diya Patel (Class 6-B, second child of Sanjay Patel!)
  const diya = await prisma.student.create({
    data: {
      admissionNumber: `ADM-2026-0002`,
      studentIdCode: `DS-2026-0002`,
      firstName: 'Diya',
      lastName: 'Patel',
      gender: 'Female',
      dateOfBirth: new Date('2015-08-22'),
      bloodGroup: 'A+',
      email: 'diya.patel@demoschool.edu',
      phone: '+91 98450 30001',
      address: '108 Palm Meadows, HSR Layout Sector 2',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560102',
      emergencyName: 'Sanjay Patel',
      emergencyPhone: '+91 98450 30001',
      emergencyRel: 'Father',
      previousSchool: 'Demo School Primary',
      previousGrade: 'Class 5 (91%)',
      sessionId: currentSession.id,
      classId: class6B.classId,
      sectionId: class6B.id,
      rollNumber: 1,
      status: 'ACTIVE',
    },
  });
  await prisma.studentParent.create({ data: { studentId: diya.id, parentId: demoParent.id, isPrimary: true } });
  createdStudents.push({ id: diya.id, classId: class6B.classId, sectionId: class6B.id, className: 'Class 6', fullName: 'Diya Patel' });
  stuSeq++;

  // Generate remaining 523 students (total 525 students!) across all sections
  for (let sIdx = 0; sIdx < sections.length; sIdx++) {
    const sec = sections[sIdx];
    const clsOrder = classes.find((c) => c.id === sec.classId)!.numericOrder;
    const countInSec = 15;
    for (let r = 1; r <= countInSec; r++) {
      if ((sec.id === class10A.id || sec.id === class6B.id) && r === 1) continue;

      const isFemale = (stuSeq + r) % 2 === 0;
      const fn = pick(isFemale ? FIRST_NAMES_F : FIRST_NAMES_M, stuSeq * 7 + r);
      const ln = pick(LAST_NAMES, stuSeq * 3 + r * 2);
      const admNo = `ADM-2026-${String(stuSeq).padStart(4, '0')}`;
      const sidCode = `DS-2026-${String(stuSeq).padStart(4, '0')}`;
      const birthYear = 2022 - clsOrder;
      const status = stuSeq % 95 === 0 ? 'TRANSFERRED' : stuSeq % 140 === 0 ? 'WITHDRAWN' : 'ACTIVE';

      const stu = await prisma.student.create({
        data: {
          admissionNumber: admNo,
          studentIdCode: sidCode,
          firstName: fn,
          lastName: ln,
          gender: isFemale ? 'Female' : 'Male',
          dateOfBirth: new Date(birthYear, stuSeq % 12, (stuSeq % 27) + 1),
          bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'O-', 'A-'], stuSeq),
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}.${stuSeq}@student.demoschool.edu`,
          phone: `+91 98${String(45000000 + stuSeq * 131).slice(0, 8)}`,
          address: `${10 + (stuSeq % 200)}, Green Glen Layout, ${pick(CITIES, stuSeq)}`,
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: `56010${stuSeq % 9}`,
          emergencyName: `${pick(FIRST_NAMES_M, stuSeq)} ${ln}`,
          emergencyPhone: `+91 99${String(10000000 + stuSeq * 271).slice(0, 8)}`,
          emergencyRel: stuSeq % 3 === 0 ? 'Mother' : 'Father',
          sessionId: currentSession.id,
          classId: sec.classId,
          sectionId: sec.id,
          rollNumber: r,
          status,
        },
      });

      // Create parent for every 2nd student or individual parent
      const p = await prisma.parent.create({
        data: {
          fullName: `${pick(FIRST_NAMES_M, stuSeq + 5)} ${ln}`,
          relationship: stuSeq % 3 === 0 ? 'Mother' : 'Father',
          phone: `+91 99${String(10000000 + stuSeq * 271).slice(0, 8)}`,
          email: `parent.${stuSeq}@gmail.com`,
          occupation: pick(['Engineer', 'Doctor', 'Business Owner', 'Teacher', 'Chartered Accountant', 'Architect'], stuSeq),
          address: `${10 + (stuSeq % 200)}, Green Glen Layout, Bengaluru`,
        },
      });
      await prisma.studentParent.create({ data: { studentId: stu.id, parentId: p.id, isPrimary: true } });

      createdStudents.push({
        id: stu.id,
        classId: sec.classId,
        sectionId: sec.id,
        className: sec.className,
        fullName: `${fn} ${ln}`,
      });
      stuSeq++;
    }
  }
  console.log(`✅ Created ${createdStudents.length} students, ${teachers.length} teachers, ${staffList.length} staff`);

  // 11. Fee Structures & Discounts
  const feeStructuresByClass = new Map<string, { id: string; name: string; category: string; amount: number; frequency: string }[]>();
  for (const cls of classes) {
    const baseTuition = 3200 + cls.numericOrder * 350;
    const structs = [
      { name: 'Tuition Fee', category: 'TUITION', amount: baseTuition, frequency: 'MONTHLY', isOptional: false },
      { name: 'Admission Fee', category: 'ADMISSION', amount: 5000, frequency: 'ONE_TIME', isOptional: false },
      { name: 'Examination Fee', category: 'EXAMINATION', amount: 1200 + cls.numericOrder * 100, frequency: 'HALF_YEARLY', isOptional: false },
      { name: 'Library & Digital Resource Fee', category: 'LIBRARY', amount: 400, frequency: 'QUARTERLY', isOptional: false },
      { name: 'Science & Computer Lab Fee', category: 'MISCELLANEOUS', amount: cls.numericOrder >= 6 ? 800 : 300, frequency: 'QUARTERLY', isOptional: false },
    ];
    const saved: any[] = [];
    for (const st of structs) {
      const rec = await prisma.feeStructure.create({
        data: {
          sessionId: currentSession.id,
          classId: cls.id,
          ...st,
        },
      });
      saved.push(rec);
    }
    feeStructuresByClass.set(cls.id, saved);
  }

  const meritDisc = await prisma.discount.create({
    data: { name: 'Merit Scholarship (25%)', type: 'PERCENTAGE', value: 25, description: 'Academic excellence scholarship' },
  });
  const siblingDisc = await prisma.discount.create({
    data: { name: 'Sibling Concession (15%)', type: 'PERCENTAGE', value: 15, description: 'Second child sibling discount' },
  });
  await prisma.discount.create({
    data: { name: 'Sports Quota Concession', type: 'FIXED', value: 1000, description: 'District/State sports representative' },
  });

  await prisma.studentDiscount.create({ data: { studentId: aarav.id, discountId: meritDisc.id, approvedBy: 'Dr. Ananya Sharma' } });
  await prisma.studentDiscount.create({ data: { studentId: diya.id, discountId: siblingDisc.id, approvedBy: 'Dr. Ananya Sharma' } });

  // 12. Fee Invoices & Payments across last 6 months (dynamic totals from feeStructures!)
  const paymentModes = ['UPI', 'ONLINE', 'BANK_TRANSFER', 'CASH', 'CHEQUE'];
  const billingMonths = [
    { label: 'July 2026', offsetDays: -150 },
    { label: 'August 2026', offsetDays: -120 },
    { label: 'September 2026', offsetDays: -90 },
    { label: 'October 2026', offsetDays: -60 },
    { label: 'November 2026', offsetDays: -30 },
    { label: 'December 2026', offsetDays: -5 },
  ];

  let invSeq = 1;
  let rcptSeq = 1;

  // Create invoices for first 120 students across recent months (and current month for all active!)
  for (let i = 0; i < createdStudents.length; i++) {
    const stu = createdStudents[i];
    const clsStructs = feeStructuresByClass.get(stu.classId) || [];
    const tuition = clsStructs.find((s) => s.category === 'TUITION')!;
    const lib = clsStructs.find((s) => s.category === 'LIBRARY')!;

    // Current month invoice for all students; historical invoices for first 90 students
    const monthsToGenerate = i < 90 ? billingMonths : [billingMonths[5]];

    for (let mIdx = 0; mIdx < monthsToGenerate.length; mIdx++) {
      const bm = monthsToGenerate[mIdx];
      const items = [
        { title: tuition.name, category: tuition.category, amount: tuition.amount },
      ];
      if (mIdx % 3 === 0) {
        items.push({ title: lib.name, category: lib.category, amount: lib.amount });
      }
      const subtotal = items.reduce((sum, it) => sum + it.amount, 0);
      const discAmt = stu.id === aarav.id ? Math.round(subtotal * 0.25) : stu.id === diya.id ? Math.round(subtotal * 0.15) : 0;

      const isCurrentMonth = bm.label === 'December 2026';
      let status = 'PAID';
      let paid = subtotal - discAmt;
      let fine = 0;

      if (isCurrentMonth) {
        if (i % 5 === 0) {
          status = 'OVERDUE';
          paid = 0;
          fine = 150;
        } else if (i % 4 === 0) {
          status = 'PENDING';
          paid = 0;
        } else if (i % 7 === 0) {
          status = 'PARTIAL';
          paid = Math.round((subtotal - discAmt) * 0.5);
        }
      }

      const totalAmount = subtotal - discAmt + fine;
      const issueDt = dateOffset(bm.offsetDays);
      const dueDt = dateOffset(bm.offsetDays + 10);

      const inv = await prisma.feeInvoice.create({
        data: {
          invoiceNumber: `INV-2026-${String(invSeq++).padStart(5, '0')}`,
          studentId: stu.id,
          sessionId: currentSession.id,
          billingPeriod: bm.label,
          planType: 'MONTHLY',
          issueDate: issueDt,
          dueDate: dueDt,
          subtotal,
          discountAmount: discAmt,
          fineAmount: fine,
          totalAmount,
          paidAmount: paid,
          status,
          items: { create: items },
        },
      });

      if (paid > 0) {
        const payDate = isCurrentMonth && i % 2 === 1 ? dateOffset(0) : dateOffset(bm.offsetDays + 4);
        await prisma.feePayment.create({
          data: {
            receiptNumber: `RCPT-2026-${String(rcptSeq++).padStart(5, '0')}`,
            invoiceId: inv.id,
            studentId: stu.id,
            amount: paid,
            paymentMode: pick(paymentModes, i + mIdx),
            transactionId: `TXN${Date.now().toString().slice(-6)}${rcptSeq}`,
            paymentDate: payDate,
            collectedBy: 'Meera Nair',
          },
        });
      }
    }
  }

  // 13. Attendance (Last 7 days for students, teachers, staff)
  const attStatuses = ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'LATE', 'ABSENT', 'LEAVE'];
  const attendanceRows: any[] = [];
  const today = dateOffset(0);

  for (let dOffset = -6; dOffset <= 0; dOffset++) {
    const dt = dateOffset(dOffset);
    if (dt.getDay() === 0) continue; // skip Sunday

    // Today: mark all active students; past days: mark first 180 students for rich trend chart
    const stuLimit = dOffset === 0 ? createdStudents.length : 180;
    for (let i = 0; i < stuLimit; i++) {
      const s = createdStudents[i];
      const st = i < 2 ? 'PRESENT' : pick(attStatuses, i * 3 + Math.abs(dOffset));
      attendanceRows.push({
        targetType: 'STUDENT',
        studentId: s.id,
        classId: s.classId,
        sectionId: s.sectionId,
        date: dt,
        status: st,
        markedById: teacherDemoUser.id,
      });
    }

    // Teacher attendance
    for (let i = 0; i < teachers.length; i++) {
      attendanceRows.push({
        targetType: 'TEACHER',
        teacherId: teachers[i].id,
        date: dt,
        status: i === 32 ? 'LEAVE' : i % 19 === 0 ? 'LATE' : 'PRESENT',
        markedById: superAdminUser.id,
      });
    }

    // Staff attendance
    for (let i = 0; i < staffList.length; i++) {
      attendanceRows.push({
        targetType: 'STAFF',
        staffId: staffList[i].id,
        date: dt,
        status: i === 12 ? 'LEAVE' : 'PRESENT',
        markedById: superAdminUser.id,
      });
    }
  }
  await prisma.attendance.createMany({ data: attendanceRows });

  // 14. Examinations, Schedules, Marks & Report Cards
  const class10 = classes.find((c) => c.name === 'Class 10')!;
  const class6 = classes.find((c) => c.name === 'Class 6')!;

  const examUT1 = await prisma.examination.create({
    data: {
      sessionId: currentSession.id,
      classId: class10.id,
      name: 'Half-Yearly Examination 2026',
      examType: 'MID_TERM',
      startDate: dateOffset(-35),
      endDate: dateOffset(-25),
      status: 'PUBLISHED',
      description: 'Comprehensive mid-term assessment for Class 10',
    },
  });

  const exam6UT1 = await prisma.examination.create({
    data: {
      sessionId: currentSession.id,
      classId: class6.id,
      name: 'Half-Yearly Examination 2026',
      examType: 'MID_TERM',
      startDate: dateOffset(-35),
      endDate: dateOffset(-25),
      status: 'PUBLISHED',
      description: 'Mid-term assessment for Class 6',
    },
  });

  await prisma.examination.create({
    data: {
      sessionId: currentSession.id,
      classId: class10.id,
      name: 'Pre-Board Examination 2026',
      examType: 'FINAL',
      startDate: dateOffset(20),
      endDate: dateOffset(30),
      status: 'SCHEDULED',
      description: 'Final board preparation examination',
    },
  });

  const examSubCodes = ['ENG', 'MAT', 'SCI', 'SST', 'HIN', 'CSC'];
  for (let i = 0; i < examSubCodes.length; i++) {
    const sub = subByCode.get(examSubCodes[i])!;
    await prisma.examSchedule.create({
      data: {
        examId: examUT1.id,
        subjectId: sub.id,
        examDate: dateOffset(-35 + i * 2),
        startTime: '09:00',
        endTime: '12:00',
        room: 'Exam Hall A',
        maxMarks: 100,
        passingMarks: 35,
      },
    });
    await prisma.examSchedule.create({
      data: {
        examId: exam6UT1.id,
        subjectId: sub.id,
        examDate: dateOffset(-35 + i * 2),
        startTime: '09:00',
        endTime: '11:30',
        room: 'Block B Rooms',
        maxMarks: 100,
        passingMarks: 35,
      },
    });
  }

  const calcGrade = (pct: number) =>
    pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : pct >= 35 ? 'D' : 'F';

  // Enter marks & report cards for Class 10 and Class 6 students
  for (const examObj of [
    { exam: examUT1, students: createdStudents.filter((s) => s.classId === class10.id) },
    { exam: exam6UT1, students: createdStudents.filter((s) => s.classId === class6.id) },
  ]) {
    const cards: { studentId: string; totalObtained: number; totalMax: number; pct: number }[] = [];
    for (let i = 0; i < examObj.students.length; i++) {
      const stu = examObj.students[i];
      let tot = 0;
      for (let j = 0; j < examSubCodes.length; j++) {
        const sub = subByCode.get(examSubCodes[j])!;
        const score = stu.id === aarav.id || stu.id === diya.id ? 86 + ((j * 3) % 12) : 52 + ((i * 7 + j * 11) % 45);
        tot += score;
        await prisma.mark.create({
          data: {
            examId: examObj.exam.id,
            studentId: stu.id,
            subjectId: sub.id,
            maxMarks: 100,
            obtainedMarks: score,
            grade: calcGrade(score),
            enteredById: teacherDemoUser.id,
          },
        });
      }
      cards.push({ studentId: stu.id, totalObtained: tot, totalMax: 600, pct: Number(((tot / 600) * 100).toFixed(2)) });
    }
    cards.sort((a, b) => b.pct - a.pct);
    for (let r = 0; r < cards.length; r++) {
      const c = cards[r];
      await prisma.reportCard.create({
        data: {
          examId: examObj.exam.id,
          studentId: c.studentId,
          totalMaxMarks: c.totalMax,
          totalObtained: c.totalObtained,
          percentage: c.pct,
          overallGrade: calcGrade(c.pct),
          resultStatus: c.pct >= 35 ? 'PASS' : 'FAIL',
          rankInClass: r + 1,
          teacherRemarks: c.pct >= 85 ? 'Consistent academic excellence and active participation.' : 'Good progress; keep practicing core concepts.',
          principalRemarks: 'Promising performance.',
        },
      });
    }
  }

  // 15. Payroll (Last 2 months)
  const payrollRows: any[] = [];
  const dNow = new Date();
  const prevMonth1 = dNow.getMonth() === 0 ? 12 : dNow.getMonth();
  const prevYear1 = dNow.getMonth() === 0 ? dNow.getFullYear() - 1 : dNow.getFullYear();

  const salaryStructs = await prisma.salaryStructure.findMany();
  let slipSeq = 1;
  for (const ss of salaryStructs) {
    const allow = ss.hraAllowance + ss.daAllowance + ss.transportAllow + ss.otherAllowance;
    const gross = ss.basicSalary + allow;
    const pf = Math.round((ss.basicSalary * ss.pfPercent) / 100);
    const ded = pf + ss.taxDeduction + ss.otherDeduction;
    const net = gross - ded;
    payrollRows.push({
      slipNumber: `PAY-${prevYear1}-${String(slipSeq++).padStart(4, '0')}`,
      employeeType: ss.employeeType,
      teacherId: ss.teacherId,
      staffId: ss.staffId,
      month: prevMonth1,
      year: prevYear1,
      workingDays: 26,
      presentDays: 26,
      unpaidLeaveDays: 0,
      basicSalary: ss.basicSalary,
      totalAllowances: allow,
      bonus: 0,
      pfDeduction: pf,
      leaveDeduction: 0,
      advanceDeduction: 0,
      otherDeductions: ss.taxDeduction + ss.otherDeduction,
      grossSalary: gross,
      netSalary: net,
      status: 'PAID',
      paymentDate: dateOffset(-10),
      paymentMode: 'BANK_TRANSFER',
    });
  }
  await prisma.payroll.createMany({ data: payrollRows });

  // 16. Vendors, Expenses & Inventory
  const v1 = await prisma.vendor.create({ data: { name: 'BESCOM Power Utilities', category: 'ELECTRICITY', contactName: 'Customer Desk', phone: '1912', email: 'billing@bescom.org' } });
  const v2 = await prisma.vendor.create({ data: { name: 'Apex Educational Supplies', category: 'STATIONERY', contactName: 'Rakesh Jain', phone: '+91 98440 55443', email: 'sales@apexsupplies.in' } });
  const v3 = await prisma.vendor.create({ data: { name: 'BuildCare Campus Infra', category: 'MAINTENANCE', contactName: 'Harish Gowda', phone: '+91 98441 77889', email: 'support@buildcare.in' } });

  await prisma.expense.createMany({
    data: [
      { title: 'Monthly Electricity & Generator Fuel', category: 'ELECTRICITY', amount: 48500, expenseDate: dateOffset(-12), vendorId: v1.id, status: 'PAID', approvedBy: 'Dr. Ananya Sharma', createdBy: 'Meera Nair' },
      { title: 'Science Lab Chemicals & Glassware', category: 'INFRASTRUCTURE', amount: 34200, expenseDate: dateOffset(-9), vendorId: v2.id, status: 'PAID', approvedBy: 'Dr. Ananya Sharma', createdBy: 'Meera Nair' },
      { title: 'Smart Board Classroom Maintenance', category: 'MAINTENANCE', amount: 18900, expenseDate: dateOffset(-4), vendorId: v3.id, status: 'APPROVED', approvedBy: 'Suresh Menon', createdBy: 'Meera Nair' },
      { title: 'Exam Answer Booklets & Stationery', category: 'STATIONERY', amount: 26400, expenseDate: dateOffset(-2), vendorId: v2.id, status: 'PENDING', createdBy: 'Meera Nair' },
      { title: 'Campus Water & Sanitation Utilities', category: 'UTILITIES', amount: 14500, expenseDate: dateOffset(-1), vendorId: v3.id, status: 'PAID', approvedBy: 'Meera Nair', createdBy: 'Meera Nair' },
    ],
  });

  const invItems = [
    { sku: 'INV-STN-001', name: 'A4 Printing Paper Reams (500 sheets)', category: 'STATIONERY', unit: 'reams', quantity: 85, minStock: 30, unitPrice: 260, location: 'Store Room A' },
    { sku: 'INV-STN-002', name: 'Whiteboard Markers (Pack of 10)', category: 'STATIONERY', unit: 'packs', quantity: 8, minStock: 15, unitPrice: 220, location: 'Store Room A' },
    { sku: 'INV-LAB-001', name: 'Compound Microscopes (Binocular)', category: 'LAB_EQUIPMENT', unit: 'pcs', quantity: 24, minStock: 20, unitPrice: 8500, location: 'Biology Lab' },
    { sku: 'INV-SPT-001', name: 'Match Grade Footballs', category: 'SPORTS', unit: 'pcs', quantity: 6, minStock: 12, unitPrice: 950, location: 'Sports Room' },
    { sku: 'INV-IT-001', name: 'Student Lab Keyboards & Mice', category: 'IT_HARDWARE', unit: 'sets', quantity: 45, minStock: 10, unitPrice: 1100, location: 'Computer Lab 1' },
    { sku: 'INV-CLN-001', name: 'Campus Disinfectant (5L Can)', category: 'CLEANING', unit: 'cans', quantity: 18, minStock: 10, unitPrice: 480, location: 'Maintenance Bay' },
  ];
  for (const it of invItems) {
    const createdItem = await prisma.inventoryItem.create({ data: it });
    await prisma.inventoryTransaction.create({
      data: { itemId: createdItem.id, type: 'IN', quantity: it.quantity, reference: 'PO-2026-001', notes: 'Opening stock', performedBy: 'Ramesh Kulkarni' },
    });
  }

  // 17. Library Books & Transactions
  const booksData = [
    { isbn: '978-0143442295', title: 'Concepts of Physics Vol 1', author: 'H.C. Verma', publisher: 'Bharati Bhawan', category: 'Science', totalCopies: 15, availableCopies: 13, shelfLocation: 'A-12', price: 495 },
    { isbn: '978-9352836314', title: 'Higher Algebra', author: 'Hall & Knight', publisher: 'Arihant', category: 'Mathematics', totalCopies: 12, availableCopies: 11, shelfLocation: 'B-04', price: 320 },
    { isbn: '978-0141036144', title: '1984', author: 'George Orwell', publisher: 'Penguin Classics', category: 'Literature', totalCopies: 10, availableCopies: 9, shelfLocation: 'C-08', price: 299 },
    { isbn: '978-0132350884', title: 'Clean Code', author: 'Robert C. Martin', publisher: 'Pearson', category: 'Computer Science', totalCopies: 8, availableCopies: 7, shelfLocation: 'D-02', price: 750 },
    { isbn: '978-8179921623', title: 'Wings of Fire', author: 'A.P.J. Abdul Kalam', publisher: 'Universities Press', category: 'Biography', totalCopies: 20, availableCopies: 18, shelfLocation: 'E-01', price: 275 },
    { isbn: '978-0545010221', title: 'World History Encyclopedia', author: 'DK Publishing', publisher: 'DK', category: 'History', totalCopies: 6, availableCopies: 6, shelfLocation: 'F-03', price: 1250 },
    { isbn: '978-0143424123', title: 'Organic Chemistry Essentials', author: 'Morrison & Boyd', publisher: 'Pearson', category: 'Science', totalCopies: 10, availableCopies: 9, shelfLocation: 'A-18', price: 690 },
    { isbn: '978-0062316110', title: 'Sapiens: A Brief History of Humankind', author: 'Yuval Noah Harari', publisher: 'Harper', category: 'General', totalCopies: 9, availableCopies: 8, shelfLocation: 'F-09', price: 599 },
  ];
  const savedBooks = [];
  for (const b of booksData) {
    savedBooks.push(await prisma.libraryBook.create({ data: b }));
  }

  await prisma.bookTransaction.createMany({
    data: [
      { bookId: savedBooks[0].id, borrowerType: 'STUDENT', studentId: aarav.id, issueDate: dateOffset(-8), dueDate: dateOffset(6), status: 'ISSUED' },
      { bookId: savedBooks[4].id, borrowerType: 'STUDENT', studentId: diya.id, issueDate: dateOffset(-20), dueDate: dateOffset(-6), status: 'OVERDUE', fineAmount: 60 },
      { bookId: savedBooks[3].id, borrowerType: 'TEACHER', teacherId: teachers[0].id, issueDate: dateOffset(-5), dueDate: dateOffset(25), status: 'ISSUED' },
      { bookId: savedBooks[2].id, borrowerType: 'STUDENT', studentId: createdStudents[5].id, issueDate: dateOffset(-22), dueDate: dateOffset(-8), returnDate: dateOffset(-9), status: 'RETURNED' },
    ],
  });

  // 18. Transport: Drivers, Vehicles, Routes & Student Allocations
  const transportData = [
    { dName: 'Mahesh Yadav', lic: 'KA01-2019001122', reg: 'KA-01-DS-4011', model: 'Tata Starbus Ultra 42S', cap: 42, rName: 'Route 1 - Indiranagar Express', code: 'RT-01', start: 'Indiranagar 100ft Rd', fee: 2200, stops: ['Indiranagar 100ft Rd', 'Domlur Flyover', 'Koramangala 4th Block', 'HSR Sector 1'] },
    { dName: 'Raju Gowda', lic: 'KA01-2018004455', reg: 'KA-01-DS-4012', model: 'Ashok Leyland Sunshine 40S', cap: 40, rName: 'Route 2 - Whitefield Shuttle', code: 'RT-02', start: 'ITPL Main Gate', fee: 2600, stops: ['ITPL Main Gate', 'Marathahalli Bridge', 'Bellandur Gate', 'Agara Junction'] },
    { dName: 'Suresh Naik', lic: 'KA01-2020007788', reg: 'KA-01-DS-4013', model: 'Eicher Skyline Pro 36S', cap: 36, rName: 'Route 3 - Jayanagar South', code: 'RT-03', start: 'Jayanagar 4th Block', fee: 2100, stops: ['Jayanagar 4th Block', 'BTM 2nd Stage', 'Silk Board', 'HSR Sector 3'] },
    { dName: 'Prakash Shetty', lic: 'KA01-2017003344', reg: 'KA-01-DS-4014', model: 'Force Traveller 26S', cap: 26, rName: 'Route 4 - Electronic City', code: 'RT-04', start: 'Infosys Gate E-City', fee: 2500, stops: ['Infosys Gate E-City', 'Hosa Road', 'Kudlu Gate', 'HSR Sector 7'] },
  ];

  const savedRoutes = [];
  for (let i = 0; i < transportData.length; i++) {
    const td = transportData[i];
    const drv = await prisma.driver.create({
      data: {
        name: td.dName,
        phone: `+91 98801 100${i}1`,
        licenseNumber: td.lic,
        licenseExpiry: new Date('2029-06-30'),
        experienceYrs: 6 + i * 2,
      },
    });
    const veh = await prisma.vehicle.create({
      data: {
        registrationNumber: td.reg,
        model: td.model,
        capacity: td.cap,
        driverId: drv.id,
        insuranceExpiry: new Date('2027-08-15'),
        fitnessExpiry: new Date('2027-09-20'),
      },
    });
    const rt = await prisma.route.create({
      data: {
        routeName: td.rName,
        routeCode: td.code,
        vehicleId: veh.id,
        startPoint: td.start,
        monthlyFee: td.fee,
        stopsJson: JSON.stringify(td.stops.map((s, idx) => ({ name: s, pickupTime: `07:${15 + idx * 12}`, dropTime: `15:${25 + idx * 12}` }))),
      },
    });
    savedRoutes.push({ id: rt.id, fee: td.fee, stops: td.stops });
  }

  for (let i = 0; i < 64; i++) {
    const rt = savedRoutes[i % savedRoutes.length];
    await prisma.transportAllocation.create({
      data: {
        studentId: createdStudents[i].id,
        routeId: rt.id,
        stopName: rt.stops[i % rt.stops.length],
        monthlyFee: rt.fee,
      },
    });
  }

  // 19. Notices, Assignments, LeaveApplications, Admissions, Notifications
  await prisma.notice.createMany({
    data: [
      { title: 'Annual Sports Meet 2026 Schedule Released', content: 'The Annual Sports Meet will be held on the Main Athletic Ground. Parents are cordially invited to attend the opening march-past at 8:30 AM.', category: 'EVENT', targetAudience: 'ALL', status: 'PUBLISHED', isPinned: true, createdById: superAdminUser.id },
      { title: 'Pre-Board Examination Timetable for Class 10 & 12', content: 'The Pre-Board Examination timetable has been published. Students must carry their School ID card and admit slip to the examination hall.', category: 'EXAM', targetAudience: 'STUDENTS', classId: class10.id, status: 'PUBLISHED', isPinned: true, createdById: teacherDemoUser.id },
      { title: 'Q3 Tuition & Transport Fee Due Date Reminder', content: 'Parents are requested to clear pending fee invoices before the 15th of the month via the Parent Portal or Accounts Office to avoid late fee charges.', category: 'FEE', targetAudience: 'PARENTS', status: 'PUBLISHED', createdById: accountantUser.id },
      { title: 'Winter Science & Robotics Exhibition Registration', content: 'Students from Classes 6 to 12 interested in showcasing STEM working models may submit project abstracts to the Science Department.', category: 'ACADEMIC', targetAudience: 'STUDENTS', status: 'PUBLISHED', createdById: teacherDemoUser.id },
      { title: 'Faculty Curriculum Review Meeting', content: 'All PGT and TGT faculty members will assemble in the Conference Hall at 2:30 PM this Friday for Q3 syllabus review.', category: 'GENERAL', targetAudience: 'TEACHERS', status: 'PUBLISHED', createdById: superAdminUser.id },
    ],
  });

  const a1 = await prisma.assignment.create({
    data: {
      title: 'Quadratic Equations & Applications Problem Set',
      description: 'Solve Exercise 4.3 questions 1 to 12 in your Mathematics notebook and upload scanned PDF solutions.',
      classId: class10A.classId,
      sectionId: class10A.id,
      subjectId: subByCode.get('MAT')!.id,
      teacherId: teachers[0].id,
      dueDate: dateOffset(4),
      maxMarks: 20,
    },
  });
  const a2 = await prisma.assignment.create({
    data: {
      title: 'Essay: Sustainable Smart Cities of Tomorrow',
      description: 'Write a 500-word analytical essay covering urban green infrastructure and clean mobility.',
      classId: class10A.classId,
      sectionId: class10A.id,
      subjectId: subByCode.get('ENG')!.id,
      teacherId: teachers[1].id,
      dueDate: dateOffset(6),
      maxMarks: 25,
    },
  });
  await prisma.assignment.create({
    data: {
      title: 'Science Worksheet: Light, Reflection & Shadows',
      description: 'Complete the ray-diagram worksheet and label angles of incidence and reflection.',
      classId: class6B.classId,
      sectionId: class6B.id,
      subjectId: subByCode.get('SCI')!.id,
      teacherId: teachers[2].id,
      dueDate: dateOffset(3),
      maxMarks: 15,
    },
  });

  await prisma.submission.create({
    data: {
      assignmentId: a1.id,
      studentId: aarav.id,
      content: 'Completed all 12 problems including word problems on speed-distance-time.',
      status: 'GRADED',
      marks: 19,
      feedback: 'Excellent step-by-step derivations!',
      gradedAt: dateOffset(-1),
    },
  });
  await prisma.submission.create({
    data: {
      assignmentId: a2.id,
      studentId: aarav.id,
      content: 'Submitted draft essay with references.',
      status: 'SUBMITTED',
    },
  });

  await prisma.leaveApplication.createMany({
    data: [
      { applicantType: 'TEACHER', teacherId: teachers[32].id, leaveType: 'SICK', fromDate: dateOffset(-1), toDate: dateOffset(1), daysCount: 3, reason: 'Viral fever and rest advised by physician', status: 'APPROVED', reviewedBy: 'Dr. Ananya Sharma', reviewedAt: dateOffset(-1) },
      { applicantType: 'TEACHER', teacherId: teachers[4].id, leaveType: 'CASUAL', fromDate: dateOffset(3), toDate: dateOffset(4), daysCount: 2, reason: 'Attending family wedding out of station', status: 'PENDING' },
      { applicantType: 'STAFF', staffId: staffList[12].id, leaveType: 'EARNED', fromDate: dateOffset(-2), toDate: dateOffset(2), daysCount: 5, reason: 'Annual family travel', status: 'APPROVED', reviewedBy: 'Suresh Menon', reviewedAt: dateOffset(-3) },
      { applicantType: 'STUDENT', studentId: createdStudents[14].id, leaveType: 'SICK', fromDate: dateOffset(0), toDate: dateOffset(1), daysCount: 2, reason: 'Recovering from seasonal flu', status: 'PENDING' },
    ],
  });

  await prisma.admission.createMany({
    data: [
      { applicationNo: 'APP-2026-0101', sessionId: currentSession.id, applicantName: 'Rhea Deshmukh', gender: 'Female', dateOfBirth: new Date('2016-03-11'), applyingForClass: 'Class 5', parentName: 'Amit Deshmukh', parentPhone: '+91 98455 11223', parentEmail: 'amit.deshmukh@gmail.com', address: 'HSR Sector 4, Bengaluru', previousSchool: 'Oakridge Primary', previousMarks: '92%', status: 'ENQUIRY' },
      { applicationNo: 'APP-2026-0102', sessionId: currentSession.id, applicantName: 'Kian Malhotra', gender: 'Male', dateOfBirth: new Date('2012-07-19'), applyingForClass: 'Class 9', parentName: 'Sanjeev Malhotra', parentPhone: '+91 98455 22334', parentEmail: 'sanjeev.m@gmail.com', address: 'Koramangala 6th Block', previousSchool: 'NPS Koramangala', previousMarks: '88%', documentsVerified: true, status: 'UNDER_REVIEW' },
      { applicationNo: 'APP-2026-0103', sessionId: currentSession.id, applicantName: 'Zara Siddiqui', gender: 'Female', dateOfBirth: new Date('2014-11-02'), applyingForClass: 'Class 7', parentName: 'Farhan Siddiqui', parentPhone: '+91 98455 33445', parentEmail: 'farhan.s@gmail.com', address: 'Bellandur Central', previousSchool: 'Gear Innovative', previousMarks: '95%', documentsVerified: true, status: 'APPROVED' },
      { applicationNo: 'APP-2026-0104', sessionId: currentSession.id, applicantName: 'Ishaan Verma', gender: 'Male', dateOfBirth: new Date('2020-01-15'), applyingForClass: 'Class 1', parentName: 'Rohit Verma', parentPhone: '+91 98455 44556', parentEmail: 'rohit.v@gmail.com', address: 'Sarjapur Road', previousSchool: 'Little Elly Preschool', status: 'APPLIED' },
      { applicationNo: 'APP-2026-0105', sessionId: currentSession.id, applicantName: 'Meera Krishnan', gender: 'Female', dateOfBirth: new Date('2010-09-24'), applyingForClass: 'Class 11', parentName: 'Venkat Krishnan', parentPhone: '+91 98455 55667', parentEmail: 'venkat.k@gmail.com', address: 'Indiranagar 12th Main', previousSchool: 'Brigade School', previousMarks: '96%', documentsVerified: true, status: 'ENROLLED', convertedStudentId: createdStudents[10].id },
    ],
  });

  await prisma.parentTeacherMessage.createMany({
    data: [
      { parentId: demoParent.id, teacherId: teachers[0].id, sender: 'PARENT', subject: 'Aarav Pre-Board Preparation', message: 'Hello Sir, could you share extra practice worksheets for Quadratic Equations before the Pre-Boards?' },
      { parentId: demoParent.id, teacherId: teachers[0].id, sender: 'TEACHER', subject: 'Re: Aarav Pre-Board Preparation', message: 'Hello Mr. Patel! Aarav is doing remarkably well. I have uploaded a challenge set in the Homework portal today.' },
    ],
  });

  await prisma.notification.createMany({
    data: [
      { userId: superAdminUser.id, title: 'New Admission Application', message: 'Kian Malhotra applied for Class 9 (APP-2026-0102).', type: 'INFO', link: '/erp/admissions' },
      { userId: superAdminUser.id, title: 'Low Inventory Alert', message: 'Whiteboard Markers & Match Grade Footballs are below minimum stock.', type: 'INFO', link: '/erp/expenses' },
      { userId: parentDemoUser.id, title: 'Half-Yearly Results Published', message: 'Report cards for Aarav Patel and Diya Patel are now available.', type: 'EXAM', link: '/erp/parent-portal' },
      { userId: studentDemoUser.id, title: 'New Assignment Posted', message: 'Quadratic Equations Problem Set due in 4 days.', type: 'HOMEWORK', link: '/erp/homework' },
    ],
  });

  // 20. Public Website CMS Sections
  await prisma.publicContent.createMany({
    data: [
      {
        section: 'HERO',
        title: 'Nurturing Curious Minds & Future Leaders',
        subtitle: 'CBSE Affiliated K-12 Institution • Est. 1998 • HSR Layout, Bengaluru',
        body: JSON.stringify({
          badge: 'Admissions Open for Academic Session 2026–27',
          ctaPrimary: 'Apply for Admission',
          ctaSecondary: 'Explore Campus',
          highlights: [
            { label: 'Students Enrolled', value: '525+' },
            { label: 'Qualified Faculty', value: '34+' },
            { label: 'Board Pass Rate', value: '100%' },
            { label: 'Smart Classrooms', value: '35' },
          ],
        }),
      },
      {
        section: 'ABOUT',
        title: 'About Demo School',
        subtitle: 'A Legacy of Academic Excellence & Holistic Growth',
        body: JSON.stringify({
          paragraphs: [
            'Founded in 1998, Demo School blends rigorous CBSE academics with experiential STEM laboratories, performing arts, and championship athletics across a lush 6-acre green campus.',
            'Our student-centered pedagogy empowers learners from Nursery through Class 12 with critical thinking, ethical leadership, and digital fluency.',
          ],
          accreditation: 'CBSE Affiliation No. CBSE/KA/2026/104289 • ISO 9001:2015 Certified Campus',
        }),
      },
      {
        section: 'PRINCIPAL_MESSAGE',
        title: "Principal's Message",
        subtitle: 'Dr. Ananya Sharma, Ph.D. in Education',
        body: JSON.stringify({
          quote: 'Education is not the filling of a pail, but the lighting of a fire.',
          message:
            'At Demo School, every child is recognized for their unique potential. Our dedicated faculty partner closely with parents to foster intellectual curiosity, resilience, and compassion in a safe, technology-enabled environment.',
        }),
      },
      {
        section: 'VISION_MISSION',
        title: 'Vision & Mission',
        subtitle: 'Guiding Principles',
        body: JSON.stringify({
          vision: 'To be a benchmark learning community inspiring lifelong curiosity, character integrity, and global citizenship.',
          mission: [
            'Deliver concept-driven, inclusive education aligned with 21st-century competencies.',
            'Maintain a nurturing teacher-student ratio with personalized mentorship.',
            'Integrate sports, sustainability, and creative arts into everyday learning.',
          ],
        }),
      },
      {
        section: 'FACILITIES',
        title: 'World-Class Facilities & Infrastructure',
        subtitle: 'Designed for Discovery & Safety',
        body: JSON.stringify([
          { name: 'Interactive Smart Classrooms', desc: 'Ergonomic classrooms equipped with 4K digital boards and high-speed campus Wi-Fi.' },
          { name: 'Integrated STEM & Robotics Labs', desc: 'Dedicated Physics, Chemistry, Biology, and AI/Robotics innovation labs.' },
          { name: 'Central Knowledge Library', desc: '12,000+ physical volumes, periodicals, and quiet digital reading zones.' },
          { name: 'GPS-Enabled Safe Transport', desc: 'Fleet of CCTV-monitored buses with verified drivers and live route tracking.' },
          { name: 'Infirmary & Counseling', desc: 'Full-time pediatric nurse, health checkups, and student wellness counselors.' },
          { name: '24/7 Campus Security', desc: 'Biometric entry gates, campus-wide CCTV surveillance, and fire-safety compliance.' },
        ]),
      },
      {
        section: 'SPORTS',
        title: 'Sports & Co-Curricular Activities',
        subtitle: 'Building Teamwork, Grit & Creativity',
        body: JSON.stringify([
          { name: 'Athletics & Football Ground', desc: 'FIFA-sized turf pitch and 200m synthetic running track.' },
          { name: 'Indoor Sports Arena', desc: 'Badminton courts, table tennis, chess academy, and yoga studio.' },
          { name: 'Swimming & Basketball', desc: 'Half-Olympic temperature-controlled pool and floodlit basketball courts.' },
          { name: 'Clubs & Societies', desc: 'Model UN, Robotics Club, Eco-Warriors, Classical Music, and Debate Society.' },
        ]),
      },
      {
        section: 'GALLERY',
        title: 'Campus Life & Photo Gallery',
        subtitle: 'Moments from Classrooms, Labs & Celebrations',
        body: JSON.stringify([
          { title: 'Annual Science & AI Expo', category: 'Academics', caption: 'Class 9 & 10 students demonstrating solar-powered rover prototypes.' },
          { title: 'Inter-House Athletics Meet', category: 'Sports', caption: 'Track relays and march-past at the Main Ground.' },
          { title: 'Central Library Reading Week', category: 'Campus', caption: 'Author interactions and book fair in the Knowledge Center.' },
          { title: 'Cultural Heritage Fest', category: 'Arts', caption: 'Classical dance and orchestra performances in the Auditorium.' },
          { title: 'Smart Classroom Workshop', category: 'STEM', caption: 'Interactive geometry and 3D simulation session.' },
          { title: 'Green Campus Plantation Drive', category: 'Community', caption: 'Eco-Club saplings planted across Sector 7 boundary.' },
        ]),
      },
      {
        section: 'EVENTS',
        title: 'Upcoming Events & News',
        subtitle: 'Stay Connected with Campus Happenings',
        body: JSON.stringify([
          { date: '2026-12-28', tag: 'Sports', title: 'Annual Sports Day & Prize Distribution', summary: 'Track finals, house relays, and chief guest felicitation.' },
          { date: '2027-01-10', tag: 'Admissions', title: 'Open House & Campus Tour 2027', summary: 'Prospective parents invited to meet faculty and tour STEM labs.' },
          { date: '2027-01-22', tag: 'Academics', title: 'Inter-School Robotics Olympiad', summary: '18 partner schools competing at Demo School Auditorium.' },
        ]),
      },
      {
        section: 'ADMISSION_INFO',
        title: 'Admissions 2026–2027',
        subtitle: 'Transparent, Merit-Oriented & Parent-Friendly Process',
        body: JSON.stringify({
          steps: [
            'Submit the Online Admission Enquiry or Application Form.',
            'Campus visit and document verification at the Admissions Desk.',
            'Student interaction / readiness assessment (Class 1 onwards).',
            'Admission confirmation, Admission Number generation & fee payment.',
          ],
          documentsRequired: [
            'Birth Certificate (copy)',
            'Previous Academic Report Card / Transfer Certificate',
            'Passport-size Photographs (4 copies)',
            'Address & Identity Proof of Parents',
          ],
        }),
      },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: superAdminUser.id,
      action: 'CREATE',
      module: 'SYSTEM',
      details: 'Initial database seed completed with 525 students, 34 teachers, and 14 staff.',
    },
  });

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

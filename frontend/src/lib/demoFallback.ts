import { ApiError } from './api';

const FIRST_M = ['Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Reyansh', 'Kabir', 'Rohan', 'Pranav', 'Siddharth', 'Dhruv', 'Harsh'];
const FIRST_F = ['Diya', 'Ananya', 'Aadhya', 'Pari', 'Myra', 'Saanvi', 'Ira', 'Anika', 'Navya', 'Riya', 'Kavya', 'Meera'];
const LAST_N = ['Patel', 'Sharma', 'Verma', 'Gupta', 'Singh', 'Nair', 'Iyer', 'Reddy', 'Kumar', 'Joshi', 'Mehta', 'Rao'];

const ROLE_CONFIGS: Record<string, { fullName: string; role: string; roleDisplayName: string; permissions: string[] }> = {
  'superadmin@demoschool.edu': { fullName: 'Vikramaditya Rao', role: 'SUPER_ADMIN', roleDisplayName: 'Super Admin', permissions: ['*'] },
  'admin@demoschool.edu': {
    fullName: 'Suresh Menon', role: 'SCHOOL_ADMIN', roleDisplayName: 'School Admin',
    permissions: ['dashboard.view','students.view','students.create','students.edit','students.delete','attendance.view','attendance.create','attendance.edit','attendance.approve','fees.view','fees.create','fees.edit','fees.approve','exams.view','exams.create','exams.edit','exams.approve','academics.view','academics.create','academics.edit','hr.view','hr.create','hr.edit','hr.approve','payroll.view','payroll.create','payroll.approve','notices.view','notices.create','notices.delete','homework.view','library.view','library.create','transport.view','transport.create','admissions.view','admissions.edit','admissions.approve','expenses.view','expenses.create','expenses.approve','reports.view','settings.view','settings.edit','public_cms.edit'],
  },
  'principal@demoschool.edu': {
    fullName: 'Dr. Ananya Sharma', role: 'PRINCIPAL', roleDisplayName: 'Principal',
    permissions: ['dashboard.view','students.view','students.edit','attendance.view','attendance.approve','fees.view','fees.approve','exams.view','exams.create','exams.approve','academics.view','hr.view','hr.approve','payroll.view','payroll.approve','notices.view','notices.create','homework.view','library.view','transport.view','admissions.view','admissions.approve','expenses.view','expenses.approve','reports.view'],
  },
  'teacher@demoschool.edu': {
    fullName: 'Rajesh Kumar', role: 'TEACHER', roleDisplayName: 'Teacher',
    permissions: ['dashboard.view','portal.view','students.view','attendance.view','attendance.create','exams.view','exams.create','exams.edit','academics.view','notices.view','notices.create','homework.view','homework.create','homework.edit','library.view','hr.view'],
  },
  'accountant@demoschool.edu': {
    fullName: 'Meera Nair', role: 'ACCOUNTANT', roleDisplayName: 'Accountant',
    permissions: ['dashboard.view','students.view','fees.view','fees.create','fees.edit','fees.approve','payroll.view','payroll.create','payroll.edit','payroll.approve','expenses.view','expenses.create','expenses.approve','notices.view','reports.view'],
  },
  'receptionist@demoschool.edu': {
    fullName: 'Priya Verma', role: 'RECEPTIONIST', roleDisplayName: 'Receptionist',
    permissions: ['dashboard.view','students.view','students.create','admissions.view','admissions.create','admissions.edit','attendance.view','notices.view','notices.create','fees.view'],
  },
  'librarian@demoschool.edu': {
    fullName: 'Arvind Joshi', role: 'LIBRARIAN', roleDisplayName: 'Librarian',
    permissions: ['dashboard.view','students.view','library.view','library.create','library.edit','notices.view','reports.view'],
  },
  'transport@demoschool.edu': {
    fullName: 'Vikram Singh', role: 'TRANSPORT_MANAGER', roleDisplayName: 'Transport Manager',
    permissions: ['dashboard.view','students.view','transport.view','transport.create','transport.edit','notices.view','reports.view'],
  },
  'student@demoschool.edu': {
    fullName: 'Aarav Patel', role: 'STUDENT', roleDisplayName: 'Student',
    permissions: ['dashboard.view','portal.view','attendance.view','fees.view','exams.view','academics.view','notices.view','homework.view','homework.create','library.view'],
  },
  'parent@demoschool.edu': {
    fullName: 'Sanjay Patel', role: 'PARENT', roleDisplayName: 'Parent',
    permissions: ['dashboard.view','portal.view','attendance.view','fees.view','exams.view','academics.view','notices.view','homework.view'],
  },
};

function createInitialState() {
  const classNames = ['Nursery','KG','Class 1','Class 2','Class 3','Class 4','Class 5','Class 6','Class 7','Class 8','Class 9','Class 10','Class 11','Class 12'];
  const subjects = [
    { id: 'sub-eng', code: 'ENG', name: 'English', category: 'CORE' },
    { id: 'sub-mat', code: 'MAT', name: 'Mathematics', category: 'CORE' },
    { id: 'sub-sci', code: 'SCI', name: 'Science', category: 'CORE' },
    { id: 'sub-sst', code: 'SST', name: 'Social Studies', category: 'CORE' },
    { id: 'sub-hin', code: 'HIN', name: 'Hindi', category: 'CORE' },
    { id: 'sub-csc', code: 'CSC', name: 'Computer Science', category: 'ELECTIVE' },
  ];

  const teachers = Array.from({ length: 34 }, (_, i) => {
    const fn = i === 0 ? 'Rajesh' : (i % 2 === 1 ? FIRST_F : FIRST_M)[i % 12];
    const ln = i === 0 ? 'Kumar' : LAST_N[(i * 3) % 12];
    const depts = ['Mathematics', 'Science', 'English', 'Social Studies', 'Computer Science', 'Languages', 'Arts & Sports'];
    return {
      id: `tch-${i + 1}`,
      employeeId: `EMP-T-${String(i + 1).padStart(3, '0')}`,
      firstName: fn,
      lastName: ln,
      department: depts[i % depts.length],
      designation: i < 5 ? 'Senior PGT' : i < 18 ? 'TGT' : 'PRT',
      qualification: 'M.Sc., B.Ed.',
      experienceYears: 4 + (i % 15),
      email: i === 0 ? 'teacher@demoschool.edu' : `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@demoschool.edu`,
      phone: `+91 98451 ${10000 + i}`,
      joiningDate: '2020-06-15T00:00:00.000Z',
      status: i === 32 ? 'ON_LEAVE' : 'ACTIVE',
    };
  });

  const staff = Array.from({ length: 14 }, (_, i) => ({
    id: `stf-${i + 1}`,
    employeeId: `EMP-S-${String(i + 1).padStart(3, '0')}`,
    firstName: ['Meera','Priya','Arvind','Vikram','Karthik','Ramesh','Sunita','Deepak','Anjali','Lakshmi','Manoj','Baldev','Kavita','Neha'][i],
    lastName: LAST_N[i % 12],
    department: ['Accounts','Reception','Library','Transport','IT','Administration','Accounts','Lab','Lab','Medical','Maintenance','Security','Library','Reception'][i],
    designation: ['Senior Accountant','Front Desk Executive','Chief Librarian','Transport Manager','System Admin','Office Superintendent','Fee Clerk','Lab Assistant','IT Lab Assistant','School Nurse','Facility Supervisor','Security Officer','Asst. Librarian','Counselor'][i],
    qualification: 'Graduate',
    experienceYears: 5 + (i % 10),
    email: `staff${i + 1}@demoschool.edu`,
    phone: `+91 98452 ${20000 + i}`,
    joiningDate: '2021-04-10T00:00:00.000Z',
    status: i === 12 ? 'ON_LEAVE' : 'ACTIVE',
  }));

  const classes = classNames.map((name, idx) => ({
    id: `cls-${idx}`,
    name,
    numericOrder: idx,
    description: `${name} CBSE curriculum`,
    _count: { students: idx >= 5 && idx <= 11 ? 45 : 30, sections: idx >= 5 && idx <= 11 ? 3 : 2 },
    subjects: subjects.slice(0, 5).map((s, si) => ({ id: `cs-${idx}-${si}`, subject: s, teacher: teachers[(idx + si) % teachers.length] })),
    sections: (idx >= 5 && idx <= 11 ? ['A', 'B', 'C'] : ['A', 'B']).map((sec, sIdx) => ({
      id: `sec-${idx}-${sec}`,
      classId: `cls-${idx}`,
      name: sec,
      roomNumber: `R-${100 + idx * 10 + sIdx + 1}`,
      capacity: 35,
      classTeacher: teachers[(idx * 2 + sIdx) % teachers.length],
      _count: { students: 15 },
    })),
  }));

  // Generate 525 realistic students!
  const students: any[] = [];
  let seq = 1;
  for (const cls of classes) {
    for (const sec of cls.sections) {
      for (let r = 1; r <= 15; r++) {
        const isAarav = cls.name === 'Class 10' && sec.name === 'A' && r === 1;
        const isDiya = cls.name === 'Class 6' && sec.name === 'B' && r === 1;
        const isF = isDiya || (!isAarav && (seq + r) % 2 === 0);
        const fn = isAarav ? 'Aarav' : isDiya ? 'Diya' : (isF ? FIRST_F : FIRST_M)[(seq + r) % 12];
        const ln = isAarav || isDiya ? 'Patel' : LAST_N[(seq * 3 + r) % 12];
        const status = seq % 95 === 0 ? 'TRANSFERRED' : seq % 140 === 0 ? 'WITHDRAWN' : 'ACTIVE';
        students.push({
          id: isAarav ? 'stu-aarav' : isDiya ? 'stu-diya' : `stu-${seq}`,
          admissionNumber: `ADM-2026-${String(seq).padStart(4, '0')}`,
          studentIdCode: `DS-2026-${String(seq).padStart(4, '0')}`,
          firstName: fn,
          lastName: ln,
          gender: isF ? 'Female' : 'Male',
          dateOfBirth: `${2022 - cls.numericOrder}-05-14T00:00:00.000Z`,
          bloodGroup: ['O+', 'A+', 'B+', 'AB+'][seq % 4],
          email: isAarav ? 'student@demoschool.edu' : `${fn.toLowerCase()}.${seq}@student.demoschool.edu`,
          phone: `+91 98450 ${String(20000 + seq).slice(0, 5)}`,
          address: `${10 + (seq % 120)}, Green Glen Layout`,
          city: 'Bengaluru',
          state: 'Karnataka',
          postalCode: '560102',
          emergencyName: isAarav || isDiya ? 'Sanjay Patel' : `${FIRST_M[seq % 12]} ${ln}`,
          emergencyPhone: isAarav || isDiya ? '+91 98450 30001' : `+91 99100 ${String(10000 + seq).slice(0, 5)}`,
          emergencyRel: 'Father',
          classId: cls.id,
          sectionId: sec.id,
          rollNumber: r,
          admissionDate: '2026-04-02T00:00:00.000Z',
          status,
          schoolClass: { id: cls.id, name: cls.name },
          section: { id: sec.id, name: sec.name, classTeacher: sec.classTeacher },
          session: { id: 'ses-1', name: '2026-2027' },
          parents: [{ parentId: `par-${seq}`, parent: { fullName: isAarav || isDiya ? 'Sanjay Patel' : `${FIRST_M[seq % 12]} ${ln}`, relationship: 'Father', phone: isAarav || isDiya ? '+91 98450 30001' : `+91 99100 ${String(10000 + seq).slice(0, 5)}`, email: `parent.${seq}@gmail.com` } }],
        });
        seq++;
      }
    }
  }

  const structures = classes.map((c) => ({
    id: `fs-${c.id}`,
    classId: c.id,
    schoolClass: { id: c.id, name: c.name },
    name: 'Tuition Fee',
    category: 'TUITION',
    amount: 3200 + c.numericOrder * 350,
    frequency: 'MONTHLY',
  }));

  const invoices = students.slice(0, 40).map((stu, i) => {
    const total = 4800 + (i % 5) * 450;
    const status = i % 5 === 0 ? 'OVERDUE' : i % 4 === 0 ? 'PENDING' : i % 7 === 0 ? 'PARTIAL' : 'PAID';
    const paid = status === 'PAID' ? total : status === 'PARTIAL' ? Math.round(total / 2) : 0;
    return {
      id: `inv-${i + 1}`,
      invoiceNumber: `INV-2026-${String(i + 1).padStart(5, '0')}`,
      studentId: stu.id,
      student: stu,
      billingPeriod: 'December 2026',
      planType: 'MONTHLY',
      issueDate: '2026-12-01T00:00:00.000Z',
      dueDate: '2026-12-15T00:00:00.000Z',
      subtotal: total,
      discountAmount: stu.id === 'stu-aarav' ? 1200 : 0,
      fineAmount: status === 'OVERDUE' ? 150 : 0,
      totalAmount: total + (status === 'OVERDUE' ? 150 : 0) - (stu.id === 'stu-aarav' ? 1200 : 0),
      paidAmount: paid,
      status,
      items: [{ id: `ii-${i}`, title: 'Tuition & Lab Fee', category: 'TUITION', amount: total }],
      payments: paid > 0 ? [{ id: `pay-${i}`, receiptNumber: `RCPT-2026-${String(i + 1).padStart(5, '0')}`, amount: paid, paymentMode: ['UPI', 'ONLINE', 'BANK_TRANSFER', 'CASH'][i % 4], paymentDate: '2026-12-08T00:00:00.000Z', collectedBy: 'Meera Nair', student: stu }] : [],
    };
  });

  const notices = [
    { id: 'n-1', title: 'Annual Sports Meet 2026 Schedule Released', content: 'The Annual Sports Meet will be held on the Main Athletic Ground. Parents are cordially invited to attend the opening march-past at 8:30 AM.', category: 'EVENT', targetAudience: 'ALL', status: 'PUBLISHED', isPinned: true, publishDate: '2026-12-10T00:00:00.000Z', createdBy: { fullName: 'Vikramaditya Rao' } },
    { id: 'n-2', title: 'Pre-Board Examination Timetable for Class 10 & 12', content: 'The Pre-Board Examination timetable has been published. Students must carry their School ID card and admit slip.', category: 'EXAM', targetAudience: 'STUDENTS', status: 'PUBLISHED', isPinned: true, publishDate: '2026-12-09T00:00:00.000Z', createdBy: { fullName: 'Rajesh Kumar' } },
    { id: 'n-3', title: 'Q3 Tuition & Transport Fee Due Date Reminder', content: 'Parents are requested to clear pending fee invoices before the 15th of the month via the Parent Portal.', category: 'FEE', targetAudience: 'PARENTS', status: 'PUBLISHED', isPinned: false, publishDate: '2026-12-08T00:00:00.000Z', createdBy: { fullName: 'Meera Nair' } },
    { id: 'n-4', title: 'Winter Science & Robotics Exhibition Registration', content: 'Students from Classes 6 to 12 interested in showcasing STEM models may submit project abstracts.', category: 'ACADEMIC', targetAudience: 'STUDENTS', status: 'PUBLISHED', isPinned: false, publishDate: '2026-12-06T00:00:00.000Z', createdBy: { fullName: 'Rajesh Kumar' } },
  ];

  const holidays = [
    { id: 'h-1', title: 'Annual Sports Day', date: '2026-12-28T00:00:00.000Z', type: 'EVENT', description: 'Track & field finals at Main Ground' },
    { id: 'h-2', title: 'Winter Break', date: '2026-12-24T00:00:00.000Z', type: 'VACATION', description: 'Winter vacation for all classes' },
    { id: 'h-3', title: 'Open House & Campus Tour', date: '2027-01-10T00:00:00.000Z', type: 'EVENT', description: 'Prospective parents campus visit' },
  ];

  const exams = [
    {
      id: 'ex-1',
      name: 'Half-Yearly Examination 2026',
      examType: 'MID_TERM',
      classId: 'cls-11',
      schoolClass: { id: 'cls-11', name: 'Class 10' },
      startDate: '2026-11-10T00:00:00.000Z',
      endDate: '2026-11-20T00:00:00.000Z',
      status: 'PUBLISHED',
      schedules: subjects.map((s, idx) => ({ id: `es-${idx}`, subjectId: s.id, subject: s, examDate: `2026-11-${10 + idx * 2}T00:00:00.000Z`, startTime: '09:00', endTime: '12:00', room: 'Exam Hall A', maxMarks: 100, passingMarks: 35 })),
    },
    {
      id: 'ex-2',
      name: 'Pre-Board Examination 2026',
      examType: 'FINAL',
      classId: 'cls-11',
      schoolClass: { id: 'cls-11', name: 'Class 10' },
      startDate: '2027-01-05T00:00:00.000Z',
      endDate: '2027-01-15T00:00:00.000Z',
      status: 'SCHEDULED',
      schedules: subjects.map((s, idx) => ({ id: `es2-${idx}`, subjectId: s.id, subject: s, examDate: `2027-01-${5 + idx * 2}T00:00:00.000Z`, startTime: '09:00', endTime: '12:00', room: 'Exam Hall A', maxMarks: 100, passingMarks: 35 })),
    },
  ];

  const class10Students = students.filter((s) => s.schoolClass.name === 'Class 10').slice(0, 15);
  const marks: any[] = [];
  const reportCards = class10Students.map((stu, i) => {
    let sum = 0;
    subjects.forEach((sub, j) => {
      const val = stu.id === 'stu-aarav' ? 90 + ((j * 2) % 8) : 65 + ((i * 7 + j * 5) % 30);
      sum += val;
      marks.push({ id: `mk-${stu.id}-${sub.id}`, examId: 'ex-1', studentId: stu.id, subjectId: sub.id, subject: sub, maxMarks: 100, obtainedMarks: val, grade: val >= 90 ? 'A+' : val >= 80 ? 'A' : 'B+' });
    });
    const pct = Number(((sum / 600) * 100).toFixed(2));
    return {
      id: `rc-${stu.id}`,
      examId: 'ex-1',
      exam: exams[0],
      studentId: stu.id,
      student: stu,
      totalMaxMarks: 600,
      totalObtained: sum,
      percentage: pct,
      overallGrade: pct >= 90 ? 'A+' : pct >= 80 ? 'A' : 'B+',
      resultStatus: 'PASS',
      rankInClass: i + 1,
      teacherRemarks: 'Consistent academic excellence and active class participation.',
    };
  }).sort((a, b) => b.percentage - a.percentage).map((r, idx) => ({ ...r, rankInClass: idx + 1 }));

  const books = [
    { id: 'bk-1', isbn: '978-0143442295', title: 'Concepts of Physics Vol 1', author: 'H.C. Verma', publisher: 'Bharati Bhawan', category: 'Science', totalCopies: 15, availableCopies: 13, shelfLocation: 'A-12', price: 495 },
    { id: 'bk-2', isbn: '978-9352836314', title: 'Higher Algebra', author: 'Hall & Knight', publisher: 'Arihant', category: 'Mathematics', totalCopies: 12, availableCopies: 11, shelfLocation: 'B-04', price: 320 },
    { id: 'bk-3', isbn: '978-0141036144', title: '1984', author: 'George Orwell', publisher: 'Penguin Classics', category: 'Literature', totalCopies: 10, availableCopies: 9, shelfLocation: 'C-08', price: 299 },
    { id: 'bk-4', isbn: '978-0132350884', title: 'Clean Code', author: 'Robert C. Martin', publisher: 'Pearson', category: 'Computer Science', totalCopies: 8, availableCopies: 7, shelfLocation: 'D-02', price: 750 },
    { id: 'bk-5', isbn: '978-8179921623', title: 'Wings of Fire', author: 'A.P.J. Abdul Kalam', publisher: 'Universities Press', category: 'Biography', totalCopies: 20, availableCopies: 18, shelfLocation: 'E-01', price: 275 },
  ];

  const routes = [
    { id: 'rt-1', routeCode: 'RT-01', routeName: 'Route 1 - Indiranagar Express', startPoint: 'Indiranagar 100ft Rd', monthlyFee: 2200, vehicle: { registrationNumber: 'KA-01-DS-4011', model: 'Tata Starbus Ultra 42S', capacity: 42, driver: { name: 'Mahesh Yadav', phone: '+91 98801 10001' } }, _count: { allocations: 18 }, stopsJson: JSON.stringify([{ name: 'Indiranagar 100ft Rd', pickupTime: '07:15' }, { name: 'Domlur Flyover', pickupTime: '07:27' }, { name: 'Koramangala 4th Block', pickupTime: '07:39' }]) },
    { id: 'rt-2', routeCode: 'RT-02', routeName: 'Route 2 - Whitefield Shuttle', startPoint: 'ITPL Main Gate', monthlyFee: 2600, vehicle: { registrationNumber: 'KA-01-DS-4012', model: 'Ashok Leyland Sunshine 40S', capacity: 40, driver: { name: 'Raju Gowda', phone: '+91 98801 10011' } }, _count: { allocations: 16 }, stopsJson: JSON.stringify([{ name: 'ITPL Main Gate', pickupTime: '07:10' }, { name: 'Marathahalli Bridge', pickupTime: '07:25' }, { name: 'Bellandur Gate', pickupTime: '07:40' }]) },
  ];

  const admissions = [
    { id: 'adm-1', applicationNo: 'APP-2026-0101', applicantName: 'Rhea Deshmukh', gender: 'Female', applyingForClass: 'Class 5', parentName: 'Amit Deshmukh', parentPhone: '+91 98455 11223', parentEmail: 'amit.d@gmail.com', previousSchool: 'Oakridge Primary', previousMarks: '92%', status: 'ENQUIRY', createdAt: '2026-12-10T00:00:00.000Z' },
    { id: 'adm-2', applicationNo: 'APP-2026-0102', applicantName: 'Kian Malhotra', gender: 'Male', applyingForClass: 'Class 9', parentName: 'Sanjeev Malhotra', parentPhone: '+91 98455 22334', parentEmail: 'sanjeev.m@gmail.com', previousSchool: 'NPS Koramangala', previousMarks: '88%', status: 'UNDER_REVIEW', createdAt: '2026-12-09T00:00:00.000Z' },
    { id: 'adm-3', applicationNo: 'APP-2026-0103', applicantName: 'Zara Siddiqui', gender: 'Female', applyingForClass: 'Class 7', parentName: 'Farhan Siddiqui', parentPhone: '+91 98455 33445', parentEmail: 'farhan.s@gmail.com', previousSchool: 'Gear Innovative', previousMarks: '95%', status: 'APPROVED', createdAt: '2026-12-08T00:00:00.000Z' },
  ];

  const school = {
    id: 'sch-1',
    name: 'Demo School',
    code: 'DEMO-01',
    tagline: 'Inspiring Excellence, Shaping Global Citizens',
    address: '42 Knowledge Park Avenue, Sector 7, HSR Layout',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560102',
    phone: '+91 80 4123 8900',
    email: 'info@demoschool.edu',
    principalName: 'Dr. Ananya Sharma',
    affiliationNumber: 'CBSE/KA/2026/104289',
  };

  const publicSections = [
    { id: 'pc-1', section: 'HERO', title: 'Nurturing Curious Minds & Future Leaders', subtitle: 'CBSE Affiliated K-12 Institution • Est. 1998 • HSR Layout, Bengaluru', body: { badge: 'Admissions Open for Academic Session 2026–27', ctaPrimary: 'Apply for Admission', highlights: [{ label: 'Students Enrolled', value: '525+' }, { label: 'Qualified Faculty', value: '34+' }, { label: 'Board Pass Rate', value: '100%' }, { label: 'Smart Classrooms', value: '35' }] } },
    { id: 'pc-2', section: 'ABOUT', title: 'About Demo School', subtitle: 'A Legacy of Academic Excellence & Holistic Growth', body: { paragraphs: ['Founded in 1998, Demo School blends rigorous CBSE academics with experiential STEM laboratories, performing arts, and championship athletics across a lush 6-acre green campus.', 'Our student-centered pedagogy empowers learners from Nursery through Class 12 with critical thinking, ethical leadership, and digital fluency.'], accreditation: 'CBSE Affiliation No. CBSE/KA/2026/104289 • ISO 9001:2015 Certified Campus' } },
    { id: 'pc-3', section: 'PRINCIPAL_MESSAGE', title: "Principal's Message", subtitle: 'Dr. Ananya Sharma, Ph.D. in Education', body: { quote: 'Education is not the filling of a pail, but the lighting of a fire.', message: 'At Demo School, every child is recognized for their unique potential. Our dedicated faculty partner closely with parents to foster intellectual curiosity, resilience, and compassion in a safe, technology-enabled environment.' } },
    { id: 'pc-4', section: 'VISION_MISSION', title: 'Vision & Mission', subtitle: 'Guiding Principles', body: { vision: 'To be a benchmark learning community inspiring lifelong curiosity, character integrity, and global citizenship.', mission: ['Deliver concept-driven, inclusive education aligned with 21st-century competencies.', 'Maintain a nurturing teacher-student ratio with personalized mentorship.', 'Integrate sports, sustainability, and creative arts into everyday learning.'] } },
    { id: 'pc-5', section: 'FACILITIES', title: 'World-Class Facilities', subtitle: 'Designed for Discovery', body: [{ name: 'Interactive Smart Classrooms', desc: 'Ergonomic classrooms equipped with 4K digital boards and campus Wi-Fi.' }, { name: 'Integrated STEM & Robotics Labs', desc: 'Dedicated Physics, Chemistry, Biology, and AI/Robotics innovation labs.' }, { name: 'Central Knowledge Library', desc: '12,000+ physical volumes, periodicals, and quiet digital reading zones.' }, { name: 'GPS-Enabled Safe Transport', desc: 'Fleet of CCTV-monitored buses with verified drivers and live route tracking.' }] },
    { id: 'pc-6', section: 'SPORTS', title: 'Sports & Activities', subtitle: 'Beyond Classrooms', body: [{ name: 'Athletics & Football Ground', desc: 'FIFA-sized turf pitch and 200m synthetic running track.' }, { name: 'Indoor Sports Arena', desc: 'Badminton courts, table tennis, chess academy, and yoga studio.' }, { name: 'Swimming & Basketball', desc: 'Half-Olympic pool and floodlit basketball courts.' }, { name: 'Clubs & Societies', desc: 'Model UN, Robotics Club, Eco-Warriors, and Debate Society.' }] },
    { id: 'pc-7', section: 'GALLERY', title: 'Campus Gallery', subtitle: 'Moments', body: [{ title: 'Annual Science & AI Expo', category: 'Academics', caption: 'Class 9 & 10 students demonstrating solar-powered rover prototypes.' }, { title: 'Inter-House Athletics Meet', category: 'Sports', caption: 'Track relays and march-past at the Main Ground.' }, { title: 'Central Library Reading Week', category: 'Campus', caption: 'Author interactions and book fair in the Knowledge Center.' }, { title: 'Campus Architecture', category: 'Campus', caption: 'Warm sunlit academic blocks surrounded by manicured greens.' }] },
    { id: 'pc-8', section: 'EVENTS', title: 'Upcoming Events', subtitle: 'Happenings', body: [{ date: '2026-12-28', tag: 'Sports', title: 'Annual Sports Day & Prize Distribution', summary: 'Track finals, house relays, and chief guest felicitation.' }, { date: '2027-01-10', tag: 'Admissions', title: 'Open House & Campus Tour 2027', summary: 'Prospective parents invited to meet faculty and tour STEM labs.' }, { date: '2027-01-22', tag: 'Academics', title: 'Inter-School Robotics Olympiad', summary: '18 partner schools competing at Demo School Auditorium.' }] },
    { id: 'pc-9', section: 'ADMISSION_INFO', title: 'Admissions 2026–2027', subtitle: 'Transparent, Merit-Oriented Process', body: { steps: ['Submit the Online Admission Enquiry or Application Form.', 'Campus visit and document verification at the Admissions Desk.', 'Student interaction / readiness assessment (Class 1 onwards).', 'Admission confirmation, Admission Number generation & fee payment.'], documentsRequired: ['Birth Certificate (copy)', 'Previous Academic Report Card / TC', 'Passport-size Photographs (4 copies)', 'Address & Identity Proof of Parents'] } },
  ];

  const expenses = [
    { id: 'exp-1', title: 'Monthly Electricity & Generator Fuel', category: 'ELECTRICITY', amount: 48500, expenseDate: '2026-12-02T00:00:00.000Z', vendor: { name: 'BESCOM Power Utilities' }, status: 'PAID' },
    { id: 'exp-2', title: 'Science Lab Chemicals & Glassware', category: 'INFRASTRUCTURE', amount: 34200, expenseDate: '2026-12-05T00:00:00.000Z', vendor: { name: 'Apex Educational Supplies' }, status: 'PAID' },
    { id: 'exp-3', title: 'Exam Answer Booklets & Stationery', category: 'STATIONERY', amount: 26400, expenseDate: '2026-12-12T00:00:00.000Z', vendor: { name: 'Apex Educational Supplies' }, status: 'PENDING' },
  ];

  const inventory = [
    { id: 'invt-1', sku: 'INV-STN-001', name: 'A4 Printing Paper Reams', category: 'STATIONERY', unit: 'reams', quantity: 85, minStock: 30, location: 'Store Room A' },
    { id: 'invt-2', sku: 'INV-STN-002', name: 'Whiteboard Markers (Pack of 10)', category: 'STATIONERY', unit: 'packs', quantity: 8, minStock: 15, location: 'Store Room A' },
    { id: 'invt-3', sku: 'INV-SPT-001', name: 'Match Grade Footballs', category: 'SPORTS', unit: 'pcs', quantity: 6, minStock: 12, location: 'Sports Room' },
  ];

  const leaves = [
    { id: 'lv-1', applicantType: 'TEACHER', teacher: teachers[4], leaveType: 'CASUAL', fromDate: '2026-12-17T00:00:00.000Z', toDate: '2026-12-18T00:00:00.000Z', daysCount: 2, reason: 'Family wedding out of station', status: 'PENDING' },
    { id: 'lv-2', applicantType: 'TEACHER', teacher: teachers[32], leaveType: 'SICK', fromDate: '2026-12-13T00:00:00.000Z', toDate: '2026-12-15T00:00:00.000Z', daysCount: 3, reason: 'Viral fever recovery', status: 'APPROVED' },
  ];

  const homework = [
    { id: 'hw-1', title: 'Quadratic Equations Problem Set', description: 'Solve Exercise 4.3 questions 1 to 12 in notebook.', classId: 'cls-11', schoolClass: { id: 'cls-11', name: 'Class 10' }, subject: subjects[1], teacher: teachers[0], dueDate: '2026-12-18T00:00:00.000Z', maxMarks: 20, submissions: [{ id: 'subm-1', studentId: 'stu-aarav', student: students.find((s) => s.id === 'stu-aarav'), content: 'Completed all 12 derivations.', status: 'GRADED', marks: 19, feedback: 'Excellent step-by-step work!' }] },
    { id: 'hw-2', title: 'Essay: Sustainable Smart Cities', description: 'Write a 500-word analytical essay on green urban design.', classId: 'cls-11', schoolClass: { id: 'cls-11', name: 'Class 10' }, subject: subjects[0], teacher: teachers[1], dueDate: '2026-12-20T00:00:00.000Z', maxMarks: 25, submissions: [] },
  ];

  const payrolls = teachers.slice(0, 12).map((t, i) => {
    const basic = 35000 + (i % 5) * 4000;
    const allow = 15000;
    const pf = Math.round(basic * 0.12);
    return {
      id: `payr-${i + 1}`,
      slipNumber: `PAY-2026-${String(i + 1).padStart(4, '0')}`,
      employeeType: 'TEACHER',
      teacher: t,
      month: 11,
      year: 2026,
      workingDays: 26,
      presentDays: 26,
      basicSalary: basic,
      totalAllowances: allow,
      bonus: 0,
      pfDeduction: pf,
      leaveDeduction: 0,
      advanceDeduction: 0,
      otherDeductions: 1000,
      grossSalary: basic + allow,
      netSalary: basic + allow - pf - 1000,
      status: 'PAID',
      paymentDate: '2026-12-01T00:00:00.000Z',
    };
  });

  return { school, classes, subjects, teachers, staff, students, structures, invoices, notices, holidays, exams, marks, reportCards, books, routes, admissions, publicSections, expenses, inventory, leaves, homework, payrolls };
}

let state: ReturnType<typeof createInitialState> | null = null;
function getState() {
  if (!state) state = createInitialState();
  return state;
}

export async function demoFallbackRequest<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const s = getState();
  const method = (options.method || 'GET').toUpperCase();
  const [cleanPath, queryStr] = path.split('?');
  const query = new URLSearchParams(queryStr || '');
  let body: any = {};
  if (typeof options.body === 'string' && options.body) {
    try { body = JSON.parse(options.body); } catch {}
  }

  // Public Website
  if (cleanPath === '/public/home') {
    const content: Record<string, any> = {};
    for (const sec of s.publicSections) content[sec.section] = sec;
    return { school: s.school, content, notices: s.notices, classes: s.classes, teachers: s.teachers.slice(0, 12), holidays: s.holidays } as T;
  }
  if (cleanPath === '/public/admission-enquiry' && method === 'POST') {
    const appNo = `APP-2026-${String(s.admissions.length + 101).padStart(4, '0')}`;
    const adm = { id: `adm-${Date.now()}`, applicationNo: appNo, ...body, status: body.isFullApplication ? 'APPLIED' : 'ENQUIRY', createdAt: new Date().toISOString() };
    s.admissions.unshift(adm);
    return { message: 'Application submitted successfully! Our Admissions Desk will reach out shortly.', applicationNo: appNo, admission: adm } as T;
  }
  if (cleanPath === '/public/contact' && method === 'POST') {
    return { message: 'Thank you for contacting Demo School. We will respond within 24 hours.' } as T;
  }

  // Auth
  if (cleanPath === '/auth/login' && method === 'POST') {
    const idf = (body.identifier || '').trim().toLowerCase();
    const matchEmail = Object.keys(ROLE_CONFIGS).find((e) => e === idf || e.split('@')[0] === idf);
    if (!matchEmail || body.password !== 'Demo@123') {
      throw new ApiError('Invalid email/username or password (Demo password: Demo@123)', 401);
    }
    const cfg = ROLE_CONFIGS[matchEmail];
    const token = `demo-token:${matchEmail}`;
    localStorage.setItem('ds_demo_user', matchEmail);
    return { token, user: { id: `u-${cfg.role}`, email: matchEmail, username: matchEmail.split('@')[0], ...cfg } } as T;
  }
  if (cleanPath === '/auth/me') {
    const email = localStorage.getItem('ds_demo_user') || 'superadmin@demoschool.edu';
    const cfg = ROLE_CONFIGS[email] || ROLE_CONFIGS['superadmin@demoschool.edu'];
    return { user: { id: `u-${cfg.role}`, email, username: email.split('@')[0], ...cfg } } as T;
  }
  if (cleanPath === '/auth/logout') return { message: 'Logged out' } as T;
  if (cleanPath === '/auth/forgot-password') return { message: 'Recovery code generated.', demoResetCode: '482910' } as T;
  if (cleanPath === '/auth/reset-password' || cleanPath === '/auth/change-password') return { message: 'Password updated successfully.' } as T;

  // Dashboard
  if (cleanPath === '/dashboard/summary') {
    const activeStudents = s.students.filter((st) => st.status === 'ACTIVE').length;
    const pendingFees = s.invoices.reduce((acc, i) => acc + Math.max(0, i.totalAmount - i.paidAmount), 0);
    return {
      kpis: {
        totalStudents: activeStudents,
        totalTeachers: s.teachers.length,
        totalStaff: s.staff.length,
        totalClasses: s.classes.length,
        todayAttendancePercent: 93,
        todayAttendanceCount: '481/517',
        feeCollectionToday: 42800,
        monthlyFeeCollection: 1245000,
        pendingFees,
        totalExpenses: s.expenses.reduce((a, e) => a + e.amount, 0),
        upcomingEventsCount: s.holidays.length,
        newAdmissionEnquiries: s.admissions.length,
        staffOnLeave: 2,
      },
      charts: {
        financialTrend: [
          { month: 'Jul 26', feeCollection: 1420000, expenses: 185000 },
          { month: 'Aug 26', feeCollection: 1380000, expenses: 162000 },
          { month: 'Sep 26', feeCollection: 1510000, expenses: 210000 },
          { month: 'Oct 26', feeCollection: 1490000, expenses: 174000 },
          { month: 'Nov 26', feeCollection: 1560000, expenses: 192000 },
          { month: 'Dec 26', feeCollection: 1245000, expenses: 109100 },
        ],
        attendanceTrend: [
          { date: 'Dec 8', rate: 92 }, { date: 'Dec 9', rate: 94 }, { date: 'Dec 10', rate: 91 },
          { date: 'Dec 11', rate: 95 }, { date: 'Dec 12', rate: 93 }, { date: 'Dec 14', rate: 93 },
        ],
        classDistribution: s.classes.map((c) => ({ name: c.name, students: c._count.students })),
        admissionStats: [
          { status: 'ENQUIRY', count: 6 }, { status: 'APPLIED', count: 5 },
          { status: 'UNDER_REVIEW', count: 3 }, { status: 'APPROVED', count: 4 }, { status: 'ENROLLED', count: 8 },
        ],
      },
      upcomingEvents: s.holidays,
      recentActivities: [
        { id: 'a1', details: 'Published Half-Yearly Examination 2026 Report Cards', user: { fullName: 'Dr. Ananya Sharma' }, createdAt: new Date().toISOString() },
        { id: 'a2', details: 'Collected fee receipts via Parent Portal', user: { fullName: 'Meera Nair' }, createdAt: new Date().toISOString() },
      ],
      pendingApprovals: {
        leaveRequests: s.leaves.filter((l) => l.status === 'PENDING').length,
        expenseApprovals: s.expenses.filter((e) => e.status === 'PENDING').length,
        admissionReviews: s.admissions.filter((a) => a.status !== 'ENROLLED').length,
        lowStockAlerts: s.inventory.filter((i) => i.quantity <= i.minStock).length,
      },
      notifications: [
        { id: 'nt1', title: 'New Admission Enquiry', message: 'Rhea Deshmukh applied for Class 5.' },
        { id: 'nt2', title: 'Low Inventory Alert', message: 'Whiteboard Markers & Footballs below min stock.' },
      ],
    } as T;
  }

  // Academics
  if (cleanPath === '/academics/overview') {
    return { sessions: [{ id: 'ses-1', name: '2026-2027', isCurrent: true }], classes: s.classes, subjects: s.subjects, holidays: s.holidays, teachers: s.teachers } as T;
  }
  if (cleanPath === '/academics/timetable') {
    const entries = [1, 2, 3, 4, 5, 6].flatMap((day) =>
      [1, 2, 3, 4, 5, 6].map((p) => ({
        id: `tt-${day}-${p}`,
        dayOfWeek: day,
        periodNo: p,
        startTime: `${7 + p}:30`,
        endTime: `${8 + p}:15`,
        classroom: 'R-201',
        subject: s.subjects[(day + p) % s.subjects.length],
        teacher: s.teachers[(day + p) % s.teachers.length],
      }))
    );
    return { entries } as T;
  }
  if (cleanPath === '/academics/holidays' && method === 'POST') {
    const h = { id: `h-${Date.now()}`, ...body };
    s.holidays.push(h);
    return { holiday: h } as T;
  }

  // Students
  if (cleanPath === '/students' && method === 'GET') {
    const search = (query.get('search') || '').toLowerCase();
    const classId = query.get('classId') || '';
    const sectionId = query.get('sectionId') || '';
    const status = query.get('status') || '';
    const page = Number(query.get('page') || 1);
    const limit = Number(query.get('limit') || 25);
    const filtered = s.students.filter((st) => {
      if (classId && st.classId !== classId) return false;
      if (sectionId && st.sectionId !== sectionId) return false;
      if (status && st.status !== status) return false;
      if (search && !`${st.firstName} ${st.lastName} ${st.admissionNumber} ${st.studentIdCode}`.toLowerCase().includes(search)) return false;
      return true;
    });
    return {
      students: filtered.slice((page - 1) * limit, page * limit),
      pagination: { total: filtered.length, page, limit, totalPages: Math.max(1, Math.ceil(filtered.length / limit)) },
    } as T;
  }
  if (cleanPath === '/students' && method === 'POST') {
    const cls = s.classes.find((c) => c.id === body.classId) || s.classes[0];
    const sec = cls.sections.find((x: any) => x.id === body.sectionId) || cls.sections[0];
    const seq = s.students.length + 1;
    const stu = {
      id: `stu-${Date.now()}`,
      admissionNumber: `ADM-2026-${String(seq).padStart(4, '0')}`,
      studentIdCode: `DS-2026-${String(seq).padStart(4, '0')}`,
      ...body,
      schoolClass: { id: cls.id, name: cls.name },
      section: { id: sec.id, name: sec.name },
      status: 'ACTIVE',
      parents: [{ parentId: 'p-new', parent: { fullName: body.parentName, relationship: 'Father', phone: body.parentPhone } }],
    };
    s.students.unshift(stu);
    return { student: stu } as T;
  }
  if (cleanPath.startsWith('/students/')) {
    const id = cleanPath.split('/')[2];
    const stu = s.students.find((x) => x.id === id) || s.students[0];
    return { student: { ...stu, feeInvoices: s.invoices.slice(0, 3), reportCards: s.reportCards.slice(0, 1), attendances: [], documents: [] } } as T;
  }

  // Attendance
  if (cleanPath === '/attendance') {
    const targetType = query.get('targetType') || 'STUDENT';
    const classId = query.get('classId') || s.classes[0].id;
    const sectionId = query.get('sectionId') || s.classes[0].sections[0].id;
    if (targetType === 'TEACHER') {
      return { sheet: s.teachers.map((t) => ({ teacherId: t.id, employeeId: t.employeeId, name: `${t.firstName} ${t.lastName}`, department: t.department, status: t.status === 'ON_LEAVE' ? 'LEAVE' : 'PRESENT' })) } as T;
    }
    if (targetType === 'STAFF') {
      return { sheet: s.staff.map((st) => ({ staffId: st.id, employeeId: st.employeeId, name: `${st.firstName} ${st.lastName}`, department: st.department, status: st.status === 'ON_LEAVE' ? 'LEAVE' : 'PRESENT' })) } as T;
    }
    const list = s.students.filter((st) => st.classId === classId && st.sectionId === sectionId);
    return { sheet: list.map((st) => ({ studentId: st.id, rollNumber: st.rollNumber, admissionNumber: st.admissionNumber, name: `${st.firstName} ${st.lastName}`, status: 'PRESENT' })) } as T;
  }
  if (cleanPath === '/attendance/bulk') return { message: 'Attendance saved successfully', count: body.entries?.length || 0 } as T;
  if (cleanPath === '/attendance/monthly-report') {
    return {
      report: s.students.slice(0, 20).map((st, idx) => ({
        studentId: st.id, admissionNumber: st.admissionNumber, name: `${st.firstName} ${st.lastName}`,
        className: `${st.schoolClass.name}-${st.section.name}`, present: 20 - (idx % 3), late: idx % 2, absent: idx % 3, leave: 0, percentage: 90 - (idx % 8),
      })),
    } as T;
  }

  // Fees
  if (cleanPath === '/fees/invoices') return { invoices: s.invoices } as T;
  if (cleanPath === '/fees/structures') return { structures: s.structures } as T;
  if (cleanPath === '/fees/payments' && method === 'GET') return { payments: s.invoices.flatMap((i) => i.payments) } as T;
  if (cleanPath === '/fees/payments' && method === 'POST') {
    const inv = s.invoices.find((i) => i.id === body.invoiceId);
    const pay = { id: `pay-${Date.now()}`, receiptNumber: `RCPT-2026-${Date.now().toString().slice(-4)}`, amount: body.amount, paymentMode: body.paymentMode, paymentDate: new Date().toISOString(), collectedBy: 'Meera Nair', student: inv?.student, invoice: inv };
    if (inv) {
      inv.paidAmount += body.amount;
      inv.status = inv.paidAmount >= inv.totalAmount ? 'PAID' : 'PARTIAL';
      inv.payments.push(pay);
    }
    return { payment: pay, invoice: inv } as T;
  }
  if (cleanPath === '/fees/defaulters') return { defaulters: s.invoices.filter((i) => i.status !== 'PAID') } as T;
  if (cleanPath === '/fees/discounts') return { discounts: [{ id: 'd1', name: 'Merit Scholarship (25%)', type: 'PERCENTAGE', value: 25, description: 'Academic excellence', _count: { studentDiscounts: 12 } }, { id: 'd2', name: 'Sibling Concession (15%)', type: 'PERCENTAGE', value: 15, description: 'Second child discount', _count: { studentDiscounts: 24 } }] } as T;
  if (cleanPath === '/fees/invoices/generate') return { message: 'Generated dynamic invoices', count: 15 } as T;

  // Exams
  if (cleanPath === '/exams') return { exams: s.exams } as T;
  if (cleanPath.endsWith('/results')) {
    return { reportCards: s.reportCards, marks: s.marks, subjectPerformance: s.subjects.map((sub, i) => ({ subject: sub.name, avgPercentage: 82 + (i % 9), passRate: 98 })) } as T;
  }
  if (cleanPath.endsWith('/marks') && method === 'GET') {
    return { exam: s.exams[0], students: s.students.filter((st) => st.schoolClass.name === 'Class 10').slice(0, 15), markMap: {} } as T;
  }
  if (cleanPath.endsWith('/marks') || cleanPath.endsWith('/generate-results')) {
    return { message: 'Updated examination records!' } as T;
  }

  // HR, Payroll, Notices, Homework, Library, Transport, Admissions, Expenses
  if (cleanPath === '/hr/employees') return { teachers: s.teachers, staff: s.staff } as T;
  if (cleanPath === '/hr/leaves' && method === 'GET') return { leaves: s.leaves } as T;
  if (cleanPath === '/hr/leaves' && method === 'POST') { const lv = { id: `lv-${Date.now()}`, ...body, daysCount: 2, status: 'PENDING' }; s.leaves.unshift(lv); return { leave: lv } as T; }
  if (cleanPath === '/payroll') return { payrolls: s.payrolls } as T;
  if (cleanPath === '/payroll/structures') return { structures: s.teachers.slice(0, 10).map((t, i) => ({ id: `ss-${i}`, employeeType: 'TEACHER', teacher: t, basicSalary: 35000, hraAllowance: 8750, daAllowance: 5250, transportAllow: 2500, otherAllowance: 1500, pfPercent: 12, bankName: 'HDFC Bank', accountNumber: `5010004${i}` })) } as T;
  if (cleanPath === '/notices' && method === 'GET') return { notices: s.notices } as T;
  if (cleanPath === '/notices' && method === 'POST') { const n = { id: `n-${Date.now()}`, ...body, publishDate: new Date().toISOString() }; s.notices.unshift(n); return { notice: n } as T; }
  if (cleanPath === '/homework') return { assignments: s.homework } as T;
  if (cleanPath === '/library/books') return { books: s.books } as T;
  if (cleanPath === '/library/transactions') return { transactions: [{ id: 'lt-1', book: s.books[0], student: s.students[0], borrowerType: 'STUDENT', issueDate: '2026-12-06', dueDate: '2026-12-20', fineAmount: 0, status: 'ISSUED' }] } as T;
  if (cleanPath === '/transport/overview') return { routes: s.routes, allocations: s.students.slice(0, 12).map((st, i) => ({ id: `ta-${i}`, student: st, route: s.routes[i % 2], stopName: 'Domlur Flyover', monthlyFee: 2200, status: 'ACTIVE' })) } as T;
  if (cleanPath === '/admissions') return { admissions: s.admissions } as T;
  if (cleanPath === '/expenses') return { expenses: s.expenses, vendors: [{ id: 'v1', name: 'Apex Educational Supplies' }], inventory: s.inventory, lowStockAlerts: s.inventory.filter((i) => i.quantity <= i.minStock) } as T;

  // Portals
  if (cleanPath === '/portal/student') {
    const aarav = s.students.find((x) => x.id === 'stu-aarav') || s.students[0];
    return { student: aarav, attendancePercentage: 96, pendingFeeTotal: 3600, invoices: s.invoices.slice(0, 3), payments: s.invoices[1].payments, reportCards: s.reportCards.filter((r) => r.studentId === aarav.id), homework: s.homework, notices: s.notices, timetable: [1, 2, 3, 4].map((p) => ({ id: `tp-${p}`, dayOfWeek: 1, periodNo: p, startTime: `${7 + p}:30`, endTime: `${8 + p}:15`, subject: s.subjects[p] })), libraryTx: [{ id: 'lt-1', book: s.books[0], status: 'ISSUED' }], examSchedules: s.exams[0].schedules } as T;
  }
  if (cleanPath === '/portal/parent') {
    const aarav = s.students.find((x) => x.id === 'stu-aarav') || s.students[0];
    const diya = s.students.find((x) => x.id === 'stu-diya') || s.students[1];
    const sel = query.get('childId') === diya.id ? diya : aarav;
    return {
      parent: { fullName: 'Sanjay Patel', messages: [{ id: 'm1', sender: 'TEACHER', teacher: s.teachers[0], subject: 'Pre-Board Preparation', message: 'Aarav is performing strongly in Mathematics.', createdAt: new Date().toISOString() }] },
      children: [aarav, diya],
      selectedChildId: sel.id,
      childBundle: { student: sel, attendancePercentage: 95, pendingFeeTotal: 3600, invoices: s.invoices.slice(0, 2), reportCards: s.reportCards.slice(0, 1) },
      teachers: s.teachers.slice(0, 10),
    } as T;
  }
  if (cleanPath === '/portal/teacher') {
    return {
      teacher: s.teachers[0],
      classSections: [s.classes[11].sections[0]],
      subjectMappings: [{ id: 'sm1', schoolClass: s.classes[11], subject: s.subjects[1] }],
      timetable: [1, 2, 3, 4].map((p) => ({ id: `tt-t-${p}`, dayOfWeek: 1, periodNo: p, startTime: `${7 + p}:30`, endTime: `${8 + p}:15`, classroom: 'R-201', schoolClass: s.classes[11], section: s.classes[11].sections[0], subject: s.subjects[1] })),
      assignments: s.homework,
      leaves: s.leaves,
      notices: s.notices,
    } as T;
  }

  // Reports
  if (cleanPath.startsWith('/reports/')) {
    const type = cleanPath.split('/')[2];
    return {
      title: `${type.replace(/-/g, ' ').toUpperCase()} Report`,
      type,
      headers: ['Reference', 'Student / Item', 'Class / Category', 'Amount / Metric', 'Status'],
      rows: s.invoices.slice(0, 15).map((i) => [i.invoiceNumber, `${i.student.firstName} ${i.student.lastName}`, i.student.schoolClass.name, i.totalAmount, i.status]),
    } as T;
  }

  // Settings
  if (cleanPath === '/settings/school') return { school: s.school } as T;
  if (cleanPath === '/settings/users') {
    return {
      users: Object.entries(ROLE_CONFIGS).map(([email, cfg], i) => ({ id: `u-${i}`, email, username: email.split('@')[0], fullName: cfg.fullName, isActive: true, lastLoginAt: new Date().toISOString(), role: { id: cfg.role, name: cfg.role, displayName: cfg.roleDisplayName } })),
      roles: Object.values(ROLE_CONFIGS).map((cfg, i) => ({ id: cfg.role, name: cfg.role, displayName: cfg.roleDisplayName, permissions: cfg.permissions.map((p) => ({ permissionId: p, permission: { code: p } })), _count: { users: i === 0 ? 1 : 2 } })),
      permissions: [],
    } as T;
  }
  if (cleanPath === '/settings/public-cms') return { sections: s.publicSections.map((sec) => ({ ...sec, body: typeof sec.body === 'string' ? sec.body : JSON.stringify(sec.body) })) } as T;
  if (cleanPath === '/settings/audit-logs') return { logs: [{ id: 'al-1', createdAt: new Date().toISOString(), user: { fullName: 'Vikramaditya Rao' }, module: 'SYSTEM', action: 'LOGIN', details: 'Super Admin signed in' }] } as T;

  return { ok: true } as T;
}

import { Router } from 'express';

const router = Router();

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Demo School Complete ERP API',
    version: '1.0.0',
    description: 'REST API documentation for Demo School Management System covering Auth, Students, Attendance, Fees, Exams, Academics, HR, Payroll, Library, Transport, Admissions, Expenses, Inventory, Portals, Reports, and Settings.',
  },
  servers: [{ url: '/api' }],
  paths: {
    '/auth/login': { post: { summary: 'Authenticate user with JWT & session creation' } },
    '/auth/me': { get: { summary: 'Get authenticated user profile & permissions' } },
    '/public/home': { get: { summary: 'Fetch CMS content, classes, faculty, notices for public website' } },
    '/public/admission-enquiry': { post: { summary: 'Submit online admission enquiry/application' } },
    '/dashboard/summary': { get: { summary: 'Fetch live KPIs, analytics charts, approvals, and activity feed' } },
    '/students': { get: { summary: 'Search and filter students' }, post: { summary: 'Enroll new student' } },
    '/attendance/bulk': { post: { summary: 'Mark daily bulk attendance for students, teachers, or staff' } },
    '/fees/invoices/generate': { post: { summary: 'Dynamically generate student fee invoices from fee structures' } },
    '/fees/payments': { post: { summary: 'Record fee payment and issue receipt' } },
    '/exams/{id}/generate-results': { post: { summary: 'Calculate grades, percentages, class ranks, and report cards' } },
    '/academics/timetable': { post: { summary: 'Schedule timetable period with teacher & classroom conflict checks' } },
    '/payroll/generate': { post: { summary: 'Dynamically calculate monthly payroll from salary structures & leaves' } },
    '/admissions/{id}/convert': { post: { summary: 'Convert approved admission application into an enrolled student' } },
    '/reports/{type}': { get: { summary: 'Generate JSON or CSV exportable reports across 14 categories' } },
  },
};

router.get('/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

router.get('/', (_req, res) => {
  res.send(`<!doctype html>
<html>
<head><title>Demo School ERP API Docs</title><style>body{font-family:system-ui,sans-serif;max-width:900px;margin:40px auto;padding:0 20px;color:#0f294a}code{background:#f1f5f9;padding:2px 6px;border-radius:4px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#0f294a;color:#fff}</style></head>
<body>
<h1>Demo School ERP — REST API Documentation</h1>
<p>OpenAPI Spec: <a href="/api/docs/openapi.json">/api/docs/openapi.json</a></p>
<table>
<thead><tr><th>Module</th><th>Base Path</th><th>Highlights</th></tr></thead>
<tbody>
${Object.entries(openApiSpec.paths)
  .map(([p, m]: any) => `<tr><td><code>${p}</code></td><td>${Object.keys(m).join(', ').toUpperCase()}</td><td>${Object.values(m).map((x: any) => x.summary).join(' / ')}</td></tr>`)
  .join('')}
</tbody>
</table>
</body>
</html>`);
});

export default router;

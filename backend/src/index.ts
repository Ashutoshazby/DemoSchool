import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';

import authRoutes from './routes/auth.routes';
import publicRoutes from './routes/public.routes';
import dashboardRoutes from './routes/dashboard.routes';
import studentsRoutes from './routes/students.routes';
import attendanceRoutes from './routes/attendance.routes';
import feesRoutes from './routes/fees.routes';
import examsRoutes from './routes/exams.routes';
import academicsRoutes from './routes/academics.routes';
import hrRoutes from './routes/hr.routes';
import payrollRoutes from './routes/payroll.routes';
import noticesRoutes from './routes/notices.routes';
import homeworkRoutes from './routes/homework.routes';
import libraryRoutes from './routes/library.routes';
import transportRoutes from './routes/transport.routes';
import admissionsRoutes from './routes/admissions.routes';
import expensesRoutes from './routes/expenses.routes';
import portalRoutes from './routes/portal.routes';
import reportsRoutes from './routes/reports.routes';
import settingsRoutes from './routes/settings.routes';
import docsRoutes from './routes/docs.routes';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.use('/uploads', express.static(env.UPLOAD_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Demo School ERP API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/students', studentsRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/fees', feesRoutes);
app.use('/api/exams', examsRoutes);
app.use('/api/academics', academicsRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/notices', noticesRoutes);
app.use('/api/homework', homeworkRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/admissions', admissionsRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/docs', docsRoutes);

app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`🚀 Demo School ERP Backend running at http://localhost:${env.PORT}`);
});

# Demo School — Complete School Management ERP

A production-style, full-stack School Management ERP platform for **Demo School** featuring a CMS-managed public school website, 10-role RBAC authentication, interconnected academic/financial/HR/operations modules, and dedicated Student, Parent, and Teacher portals.

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, React Router, Lucide Icons
- **Backend:** Node.js, Express, TypeScript, JWT + Session Management, Zod validation, Multer uploads, OpenAPI docs
- **Database:** Prisma ORM (SQLite pre-seeded for instant zero-config local execution + `docker-compose.yml` & `backend/prisma/schema.postgres.prisma` for PostgreSQL production deployment)

## Quick Start
### 1. Backend
```powershell
cd backend
npm install
npx prisma db push
npm run db:seed
npm run dev
```
Backend runs at `http://localhost:5000` (API Docs at `http://localhost:5000/api/docs`).

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## Demo Credentials (Password for all: `Demo@123`)
| Role | Email | Focus |
|---|---|---|
| Super Admin | `superadmin@demoschool.edu` | Full system access, RBAC, Audit Logs |
| School Admin | `admin@demoschool.edu` | Students, Admissions, HR, CMS |
| Principal | `principal@demoschool.edu` | Approvals, Academics, Results, Reports |
| Teacher | `teacher@demoschool.edu` | Classes, Attendance, Marks, Homework |
| Accountant | `accountant@demoschool.edu` | Fees, Payroll, Expenses, Financial Reports |
| Receptionist | `receptionist@demoschool.edu` | Enquiries, Admissions, Front Desk |
| Librarian | `librarian@demoschool.edu` | Book Catalog, Issue/Return, Fines |
| Transport Manager | `transport@demoschool.edu` | Vehicles, Drivers, Routes, Allocations |
| Student | `student@demoschool.edu` | Aarav Patel (Class 10-A) Portal |
| Parent | `parent@demoschool.edu` | Sanjay Patel (2 linked children: Aarav & Diya) |

## Switching to PostgreSQL
1. Run `docker compose up -d` in the repository root.
2. Replace `provider = "sqlite"` with `provider = "postgresql"` in `backend/prisma/schema.prisma` and update `DATABASE_URL` in `backend/.env`.
3. Run `npx prisma db push && npm run db:seed`.

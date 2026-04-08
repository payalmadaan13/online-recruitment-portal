# Online Recruitment Portal (HackerRank-like Platform)

A complete recruitment platform with coding assessments, role-based workflows, and admin moderation.

## Tech Stack

- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- Database: PostgreSQL + Prisma ORM
- Auth: JWT + role-based authorization (candidate, employer, admin)

## Modules Implemented

- Candidate Module:
  - Register/login
  - Manage candidate profile (skills, achievements, experience)
  - View assigned assessments
  - Submit coding challenge solutions
- Employer Module:
  - Create and manage job postings
  - Job-to-candidate skill matching endpoint
  - Assign assessments to candidates
- Challenge Module:
  - Create coding challenges (admin/employer)
  - List challenges
  - Candidate submission endpoint
- Admin Module:
  - Manage platform accounts
  - Approve/reject job postings
  - Award badges and issue certifications
  - View platform analytics

## Project Structure

- frontend: React web application
- backend: Express API + Prisma schema and seed script

## Local Setup

### 1. Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL running locally

### 2. Configure Backend Environment

1. Copy `backend/.env.example` to `backend/.env`.
2. Update `DATABASE_URL` and `JWT_SECRET` values.

### 3. Install Dependencies

From project root:

```bash
npm run install:all
```

### 4. Setup Database

```bash
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run seed
```

### 5. Run Applications

Use two terminals:

Terminal 1 (Backend):

```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):

```bash
cd frontend
npm run dev
```

- Frontend URL: http://localhost:5173
- Backend URL: http://localhost:4000
- Health endpoint: http://localhost:4000/api/health

## Default Seed Data

- Admin user:
  - Email: admin@portal.local
  - Password: Admin@12345

## API Highlights

- Auth:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
- Candidate:
  - `GET /api/candidate/profile`
  - `PUT /api/candidate/profile`
  - `GET /api/candidate/assessments`
- Employer:
  - `POST /api/employer/jobs`
  - `GET /api/employer/jobs`
  - `GET /api/employer/jobs/:jobId/matches`
  - `POST /api/employer/assessments`
- Challenges:
  - `GET /api/challenges`
  - `POST /api/challenges`
  - `POST /api/challenges/submit`
- Admin:
  - `GET /api/admin/accounts`
  - `GET /api/admin/jobs/pending`
  - `PATCH /api/admin/jobs/:jobId/moderate`
  - `POST /api/admin/badges/award`
  - `POST /api/admin/certifications/issue`
  - `GET /api/admin/analytics`

## Notes

- The candidate matching endpoint computes a score from required skills vs candidate skills.
- The frontend includes role-specific panels for demonstrating full recruitment lifecycle actions.

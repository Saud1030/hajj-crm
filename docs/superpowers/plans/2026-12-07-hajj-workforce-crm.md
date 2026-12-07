# Hajj Workforce CRM Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an Arabic RTL web app where a Hajj-season company records employees and guides, their residencies, attendance, violations, expenses, uniforms, tasks and projects, with all 12 sidebar sections in one release.

**Architecture:** Next.js App Router with server actions, Drizzle ORM on Neon Postgres, cookie-session auth. Every table carries `company_id` and every query goes through one scoping helper, so a second company can be added later without a rewrite. One company only in this release.

**Tech Stack:** Next.js 15 (TypeScript), Tailwind CSS (RTL), Drizzle ORM + `@neondatabase/serverless`, `jose` + `bcryptjs` for sessions, `@vercel/blob` for photo uploads, `exceljs` for export, Vitest, deployed on Vercel.

**Spec:** `docs/superpowers/specs/2026-12-07-hajj-workforce-crm-design.md`

## Global Constraints

- UI is Arabic, `dir="rtl"`, font IBM Plex Sans Arabic; sidebar is dark blue (`#3b4a7a` background) with the 12 section labels exactly as in the spec.
- Roles: `admin` (everything) and `data_entry` (create and edit only; no delete, no settings, no user management). Enforced server-side, never only by hiding buttons.
- Every table has `company_id`; every read and write is scoped to the session's `companyId`.
- Login is email + password. Residency alert threshold is 30 days before expiry.
- "Today" means the date in `Asia/Riyadh`.
- Photos (national ID, residency, personal photo) upload to Vercel Blob; the DB stores only the URL.

## Review Focus

- Arabic-Indic digits (`٠١٢٣`) typed in national ID or phone must be stored as Latin digits (`0123`).
- Two people with the same national ID in one company must be rejected with a readable Arabic error.
- A residency expiring today, in exactly 30 days, or yesterday must land in the right status (expiring, expiring, expired).
- A `data_entry` user calling a delete or settings action directly must get rejected even without the UI.
- Data from company A must never be returned for a session of company B.
- Attendance check-out earlier than check-in must be rejected.

---

### Task 1: Scaffold, schema, RTL shell

**Files:**
- Create: Next.js project root files, `src/db/schema.ts`, `src/db/index.ts`, `src/lib/scope.ts`, `src/components/Sidebar.tsx`, `src/app/(app)/layout.tsx`, `drizzle.config.ts`, `vitest.config.ts`
- Test: `src/lib/scope.test.ts`

**Interfaces:**
- Produces: `db` (Drizzle client); schema tables `companies, users, people, applicants, residencies, attendance, violations, expenses, uniforms, tasks, communications, projects, projectAssignments, lookups` (all with `companyId`); `scoped(companyId: string)` returning `{ eq: (col) => SQL }` helper that ANDs `company_id = companyId` into any query.

- [ ] **Step 1:** `git init`, scaffold Next.js with TypeScript and Tailwind, install dependencies above, configure RTL and the Arabic font.
- [ ] **Step 2: Write failing test** `scope.test.ts`: `scoped("a")` produces a condition that, applied to rows from companies `a` and `b` in the test DB, returns only company `a` rows.
- [ ] **Step 3:** Run `npx vitest run src/lib/scope.test.ts`. Expected: FAIL (`scoped` not defined).
- [ ] **Step 4:** Define the schema. `people`: `id, companyId, kind ('employee'|'guide'), fullName, nationalId (unique per company), phone, nationality, city, status ('active'|'inactive'), photoUrl, notes`. `residencies`: `personId, number, expiryDate (date), docUrl`. `attendance`: `personId, projectId, workDate (date), checkIn, checkOut (timestamps), location`. `violations`: `personId, date, description, penaltyAmount`. `expenses`: `personId?, projectId?, amount, date, category, description`. `uniforms`: `personId, item, size, issuedAt, returnedAt?`. `tasks`: `title, dueDate, assigneeUserId, status, reminderAt`. `communications`: `personId, note, createdBy, createdAt`. `projects`: `name, startDate, endDate, status`. `projectAssignments`: `projectId, personId`. `applicants`: `fullName, phone, kind, status ('new'|'accepted'|'rejected'), personId?`. `lookups`: `kind ('city'|'nationality'|'expense_category'), name`. `users`: `email, passwordHash, role, name`. Implement `scoped`. Generate and apply migration.
- [ ] **Step 5:** Re-run the test. Expected: PASS.
- [ ] **Step 6:** Build the sidebar with the 12 sections (collapsible groups per the screenshot) and the `(app)` layout. Commit: `feat: scaffold, schema, rtl shell`.

### Task 2: Auth, roles, users management

**Files:**
- Create: `src/lib/session.ts`, `src/lib/guard.ts`, `src/app/login/page.tsx`, `src/app/(app)/settings/users/page.tsx`, `src/scripts/seed-admin.ts`
- Test: `src/lib/guard.test.ts`

**Interfaces:**
- Consumes: `db`, `users`.
- Produces: `getSession(): Promise<SessionUser | null>` where `SessionUser = { userId: string; companyId: string; role: 'admin'|'data_entry'; name: string }`; `requireRole(...roles: Role[]): Promise<SessionUser>` (throws `Forbidden` / redirects to login); `hashPassword`, `verifyPassword`.

- [ ] **Step 1: Write failing tests** in `guard.test.ts`: `requireRole('admin')` rejects a `data_entry` session; accepts `admin`; rejects when no session.
- [ ] **Step 2:** Run, expect FAIL. Implement `session.ts` (signed JWT cookie, 7 days, httpOnly) and `guard.ts`.
- [ ] **Step 3:** Login page and logout action; users page (admin only) to add, disable users and set role. Seed script creates the first admin from `SEED_EMAIL` / `SEED_PASSWORD` env vars.
- [ ] **Step 4:** Run tests, expect PASS. Commit: `feat: auth and roles`.

### Task 3: Settings lookups

**Files:** Create `src/app/(app)/settings/lookups/page.tsx`, `src/app/(app)/settings/actions.ts`; Test `settings.test.ts`.

**Interfaces:** Consumes `requireRole`, `scoped`. Produces `listLookups(kind): Promise<{id:string;name:string}[]>` used by forms in later tasks; `addLookup(kind, name)`, `deleteLookup(id)` (admin only).

- [ ] **Step 1: Failing test:** `data_entry` calling `addLookup` throws `Forbidden`; admin succeeds.
- [ ] **Step 2:** Implement, run tests (PASS), commit: `feat: settings lookups`.

### Task 4: People (HR) with search, export, photos

**Files:** Create `src/lib/normalize.ts`, `src/app/(app)/people/page.tsx`, `people/[id]/page.tsx`, `people/actions.ts`, `src/app/api/upload/route.ts`; Test `normalize.test.ts`, `people.test.ts`.

**Interfaces:**
- Produces: `normalizeDigits(s: string): string` (Arabic-Indic and Persian digits to Latin, strips spaces); `createPerson(input): Promise<{ok:true;id:string}|{ok:false;error:string}>`; `updatePerson`, `deletePerson` (admin only); `searchPeople({ q?, kind?, status?, city? }): Promise<Person[]>`; `exportPeopleXlsx(filters): Promise<Buffer>`.

- [ ] **Step 1: Failing tests:** `normalizeDigits("٠٥٥١٢٣٤٥٦٧") === "0551234567"`; `createPerson` with a national ID already in the company returns `{ok:false}` with an Arabic message; company B's session cannot see company A's person via `searchPeople`.
- [ ] **Step 2:** Run, expect FAIL. Implement; normalize national ID and phone before save and before duplicate check.
- [ ] **Step 3:** List page with search and filters, detail page with photo upload (Blob), Excel export button. `deletePerson` guarded by `requireRole('admin')`.
- [ ] **Step 4:** Tests PASS. Commit: `feat: people management`.

### Task 5: Recruitment

**Files:** Create `src/app/(app)/recruitment/page.tsx`, `recruitment/actions.ts`; Test `recruitment.test.ts`.

**Interfaces:** Consumes `createPerson`. Produces `addApplicant`, `setApplicantStatus(id, 'accepted'|'rejected')`, `convertApplicant(id): Promise<{personId:string}>`.

- [ ] **Step 1: Failing test:** converting an accepted applicant creates a person of the same `kind` and links `applicants.personId`; converting a rejected one throws.
- [ ] **Step 2:** Implement, PASS, commit: `feat: recruitment`.

### Task 6: Residencies and expiry alerts

**Files:** Create `src/lib/expiry.ts`, `src/app/(app)/residencies/page.tsx`, `residencies/actions.ts`; Test `expiry.test.ts`.

**Interfaces:** Produces `expiryStatus(expiry: string, today: string): 'valid'|'expiring'|'expired'` (`expiring` when 0 to 30 days left inclusive, `expired` when before today); `todayInRiyadh(): string` (`YYYY-MM-DD`); `listExpiring(): Promise<ResidencyRow[]>`.

- [ ] **Step 1: Failing tests:** with today `2026-12-07`: expiry `2026-12-07` is `expiring`, `2027-01-06` is `expiring`, `2027-01-07` is `valid`, `2026-12-06` is `expired`.
- [ ] **Step 2:** Implement, PASS. Page lists residencies sorted by expiry with colored badges and a document upload.
- [ ] **Step 3:** Commit: `feat: residencies and expiry alerts`.

### Task 7: Projects and assignments

**Files:** Create `src/app/(app)/projects/page.tsx`, `projects/[id]/page.tsx`, `projects/actions.ts`; Test `projects.test.ts`.

**Interfaces:** Produces `createProject`, `assignPerson(projectId, personId)`, `unassignPerson`; assigning the same person twice is a no-op.

- [ ] **Step 1: Failing test** for double assignment, then implement, PASS, commit: `feat: projects`.

### Task 8: Attendance

**Files:** Create `src/app/(app)/attendance/page.tsx`, `attendance/actions.ts`; Test `attendance.test.ts`.

**Interfaces:** Produces `recordAttendance({ personId, projectId, workDate, checkIn, checkOut?, location }): Promise<Result>`; rejects `checkOut < checkIn`.

- [ ] **Step 1: Failing test:** check-out before check-in returns `{ok:false}` with an Arabic message; valid record saves.
- [ ] **Step 2:** Implement with a daily view filtered by project and date, PASS, commit: `feat: attendance`.

### Task 9: Violations and penalties

**Files:** Create `src/app/(app)/violations/page.tsx`, `violations/actions.ts`; Test `violations.test.ts`.

- [ ] **Step 1: Failing test:** `addViolation` with negative `penaltyAmount` is rejected; `data_entry` cannot delete.
- [ ] **Step 2:** Implement `addViolation(input)`, `deleteViolation(id)` (admin), list per person with penalty total. PASS, commit: `feat: violations`.

### Task 10: Expenses

**Files:** Create `src/app/(app)/expenses/page.tsx`, `expenses/actions.ts`; Test `expenses.test.ts`.

- [ ] **Step 1: Failing test:** amount must be greater than zero; an expense must have a person or a project; totals by project are correct.
- [ ] **Step 2:** Implement `addExpense`, `totalsByProject(): Promise<{projectId:string;total:number}[]>`, category from lookups. PASS, commit: `feat: expenses`.

### Task 11: Uniforms

**Files:** Create `src/app/(app)/uniforms/page.tsx`, `uniforms/actions.ts`; Test `uniforms.test.ts`.

- [ ] **Step 1: Failing test:** `returnUniform(id)` sets `returnedAt`; returning twice is rejected.
- [ ] **Step 2:** Implement `issueUniform`, `returnUniform`; list shows who still holds items. PASS, commit: `feat: uniforms`.

### Task 12: Tasks and communications

**Files:** Create `src/app/(app)/tasks/page.tsx`, `tasks/actions.ts`; Test `tasks.test.ts`.

- [ ] **Step 1: Failing test:** `dueTasks(today)` returns open tasks with `reminderAt` on or before today in Riyadh time; communication log entries record the author and time.
- [ ] **Step 2:** Implement `createTask`, `completeTask`, `dueTasks`, `logCommunication`. PASS, commit: `feat: tasks and communications`.

### Task 13: Dashboard and account

**Files:** Create `src/app/(app)/page.tsx`, `src/app/(app)/account/page.tsx`; Test `dashboard.test.ts`.

**Interfaces:** Consumes `listExpiring`, `dueTasks`, `totalsByProject`. Produces `dashboardStats(): Promise<{ employees:number; guides:number; expiring:number; expired:number; openTasks:number }>`.

- [ ] **Step 1: Failing test:** counts match seeded data and ignore another company's rows.
- [ ] **Step 2:** Implement dashboard cards and the account page (name, change password). PASS, commit: `feat: dashboard and account`.

### Task 14: Deploy

- [ ] **Step 1:** Create the Vercel project and Neon database, set env vars (`DATABASE_URL`, `SESSION_SECRET`, `BLOB_READ_WRITE_TOKEN`, seed vars), run migrations and the seed script.
- [ ] **Step 2:** Run the full test suite (`npx vitest run`, all PASS), deploy, then log in on the live URL and create one person, one residency and one attendance record as a smoke test.
- [ ] **Step 3:** Commit: `chore: deploy config`.

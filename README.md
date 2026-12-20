# Student Assessment Platform

A web-based, role-based student assessment and examination management platform developed collaboratively by **10 student teams (28 members)** for our M.Sc. Computer Science department project.

> **Current Status:** Repository Foundation (Phase 1). Monorepo layout, configuration, CI checks, Docker Compose infrastructure, and team governance documentation are in place. Full Next.js and NestJS application implementations begin on assigned feature branches starting in Phase 2.

---

## Project Objectives

- Provide a secure, reliable, and scalable platform where:
  - **Students** can attend assigned assessments and view approved results.
  - **Teachers (Faculty)** can manage question banks, create and schedule assessments, evaluate submissions, and review performance.
  - **Administrators** can manage users, roles, and academic activities.
- Maintain strict separation of module ownership across all 10 teams so work integrates cleanly without conflicts.
- Ensure approved gamification or ranking features are introduced **only when explicitly approved** (no unapproved XP, coins, streaks, or ranking formulas).

---

## Technology Stack

| Layer              | Technologies                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------- |
| **Frontend**       | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod |
| **Backend**        | Node.js, NestJS, TypeScript, REST API, Swagger / OpenAPI                                  |
| **Authentication** | Keycloak, OpenID Connect (OIDC), JWT validation, RBAC (`ADMIN`, `TEACHER`, `STUDENT`)     |
| **Database**       | PostgreSQL, Prisma ORM                                                                    |
| **Testing**        | Jest, Vitest, Playwright                                                                  |
| **Dev Tools**      | Git, GitHub, pnpm, Docker Compose, GitHub Actions, ESLint, Prettier                       |

---

## Repository Structure

```text
student-assessment-platform/
├── apps/
│   ├── web/                    # Frontend workspace (Next.js foundation)
│   └── api/                    # Backend workspace (NestJS + Prisma governance)
├── packages/
│   ├── ui/                     # Shared UI primitives
│   ├── types/                  # Shared TypeScript contracts
│   ├── validators/             # Shared Zod validation schemas
│   ├── api-client/             # Shared REST API client
│   └── config/                 # Shared configuration notes/presets
├── infrastructure/             # Docker Compose (PostgreSQL + Keycloak)
├── docs/                       # Architecture, API, DB, workflow, setup & team guides
│   └── teams/                  # Individual guides for Teams A–J
├── scripts/                    # Environment verification script
├── .github/                    # Workflows, PR template, Issue templates
├── .env.example                # Safe placeholder environment variables
├── .gitattributes              # LF/CRLF normalization for Windows & CI
├── .gitignore
├── CONTRIBUTING.md
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## Team Allocation Summary

| Team  | Module                                    | Members                                             | Branch                                 | Guide                                                       |
| ----- | ----------------------------------------- | --------------------------------------------------- | -------------------------------------- | ----------------------------------------------------------- |
| **A** | Dashboard & Navigation Management         | Dhanusri P, Kavya M, Shahana S                      | `feature/dashboard-navigation`         | [Team A](docs/teams/TEAM_A_DASHBOARD_NAVIGATION.md)         |
| **B** | Authentication & Authorization Management | Dharini SR, Steni Grace M, Suji C                   | `feature/authentication-authorization` | [Team B](docs/teams/TEAM_B_AUTHENTICATION_AUTHORIZATION.md) |
| **C** | User & Profile Management                 | Jophina Johnson, Mathushri SK, Princy Subhiksha B   | `feature/user-profile`                 | [Team C](docs/teams/TEAM_C_USER_PROFILE.md)                 |
| **D** | Question Bank Management                  | Harshini T, Kavya C, Sowmya G                       | `feature/question-bank`                | [Team D](docs/teams/TEAM_D_QUESTION_BANK.md)                |
| **E** | Assessment Creation & Configuration       | Bhuvaneswari K, Dhanya Sri G, Laksanya R            | `feature/assessment-creation`          | [Team E](docs/teams/TEAM_E_ASSESSMENT_CREATION.md)          |
| **F** | Assessment Scheduling & Assignment        | Ashwin Kumar S, Praveenraj R, Tamilarasu T          | `feature/assessment-scheduling`        | [Team F](docs/teams/TEAM_F_ASSESSMENT_SCHEDULING.md)        |
| **G** | Student Examination Management            | Harini L, Mithra R                                  | `feature/student-examination`          | [Team G](docs/teams/TEAM_G_STUDENT_EXAMINATION.md)          |
| **H** | Evaluation & Grading Management           | Muthu Karuppan NK, Surya Prakash S N, Varun Kumar D | `feature/evaluation-grading`           | [Team H](docs/teams/TEAM_H_EVALUATION_GRADING.md)           |
| **I** | Results & Performance Analytics           | Ajeestheen M, Sakthi S, Vishnu Ram M                | `feature/results-analytics`            | [Team I](docs/teams/TEAM_I_RESULTS_ANALYTICS.md)            |
| **J** | Notification & Announcement Management    | Sandiya P, Sanjana P                                | `feature/notifications-announcements`  | [Team J](docs/teams/TEAM_J_NOTIFICATIONS_ANNOUNCEMENTS.md)  |

Full details: [docs/TEAM_ALLOCATION.md](docs/TEAM_ALLOCATION.md)

---

## Quick Start (Local Development)

See the full Windows-friendly instructions in [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md).

```bash
# 1. Enable pnpm via Corepack (one-time)
corepack enable
corepack prepare pnpm@10.12.1 --activate

# 2. Install workspace dependencies
pnpm install

# 3. Copy environment template and update local placeholders
copy .env.example .env   # PowerShell / cmd (or: cp .env.example .env)

# 4. Verify local environment
pnpm verify:env

# 5. Run workspace checks
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Start PostgreSQL and Keycloak locally (after updating `.env`):

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d
```

---

## Development Commands

| Command                 | Purpose                                                              |
| ----------------------- | -------------------------------------------------------------------- |
| `pnpm verify:env`       | Verify Node, Git, pnpm, Docker, required files, and `.env` presence  |
| `pnpm validate:env`     | Validate `.env` variables without printing secret values             |
| `pnpm security:secrets` | Scan repository files for accidental secrets / tracked `.env` files  |
| `pnpm security:audit`   | Audit dependencies for moderate+ vulnerabilities                     |
| `pnpm security:check`   | Run secret scan and dependency audit                                 |
| `pnpm format:check`     | Check formatting with Prettier                                       |
| `pnpm format`           | Format files with Prettier                                           |
| `pnpm lint`             | Run ESLint across the repository                                     |
| `pnpm typecheck`        | Run TypeScript type checks across all workspaces                     |
| `pnpm test`             | Run unit tests with Vitest                                           |
| `pnpm build`            | Build all workspace packages                                         |
| `pnpm dev`              | Run workspace dev commands in parallel (placeholders during Phase 1) |

---

## Documentation Index

- [Security Policy](SECURITY.md)
- [Security Audit](docs/SECURITY_AUDIT.md)
- [Security Standards & Specs](docs/SECURITY_STANDARDS.md)
- [Team Allocation](docs/TEAM_ALLOCATION.md)
- [Module Responsibilities](docs/MODULE_RESPONSIBILITIES.md)
- [Module Dependencies](docs/MODULE_DEPENDENCIES.md)
- [Architecture Overview](docs/ARCHITECTURE.md)
- [API Contracts Governance](docs/API_CONTRACTS.md)
- [Database Design & Ownership](docs/DATABASE_DESIGN.md)
- [Development Workflow](docs/DEVELOPMENT_WORKFLOW.md)
- [Setup Guide (Windows & Local Services)](docs/SETUP_GUIDE.md)
- [Contributing Guidelines](CONTRIBUTING.md)

---

## Security & Contribution Summary

- Never commit directly to `main`; submit changes via pull request from your team's assigned branch.
- Never commit secrets, passwords, API keys, or `.env` files.
- Never expose assessment answer keys to students during an active examination.
- Enforce Keycloak JWT validation and RBAC (`ADMIN`, `TEACHER`, `STUDENT`) on protected API routes.
- See [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

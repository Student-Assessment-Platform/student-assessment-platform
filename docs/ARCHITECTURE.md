# Architecture Overview

## System Context

The Student Assessment Platform uses a **modular monolith backend** (`apps/api`) paired with a **feature-based Next.js frontend** (`apps/web`) inside a **pnpm monorepo**.

```mermaid
flowchart LR
    Browser["Web Browser (Students / Teachers / Admins)"]
    Web["apps/web (Next.js + React + Tailwind/shadcn + TanStack Query)"]
    KC["Keycloak (OIDC / JWT / Roles)"]
    API["apps/api (NestJS REST + Swagger/OpenAPI)"]
    DB["PostgreSQL (Prisma ORM)"]

    Browser --> Web
    Browser <--> KC
    Web -->|Bearer JWT / REST /api/v1| API
    API -->|JWKS / Token Validation| KC
    API -->|Prisma Queries & Transactions| DB
```

---

## Key Architectural Decisions

1. **Monorepo with pnpm workspaces** — Shares contracts (`@sap/types`), validation schemas (`@sap/validators`), REST client wrappers (`@sap/api-client`), UI primitives (`@sap/ui`), and configuration (`@sap/config`).
2. **Modular Monolith Backend (NestJS)** — One deployable API with 10 isolated feature modules matching the 10 student teams. Keeps local development, transactions, and integration testing simple without premature microservices overhead.
3. **Feature-Based Frontend (Next.js)** — Each team develops inside `apps/web/src/features/<module>/` while Team A coordinates the shared shell and navigation.
4. **Keycloak for Identity** — Passwords, sign-in flows, sessions, and role issuance (`ADMIN`, `TEACHER`, `STUDENT`) are delegated to Keycloak via OpenID Connect. PostgreSQL stores only application references and domain data.
5. **PostgreSQL + Prisma ORM** — Single relational database with strict entity ownership boundaries and reviewed migrations.

---

## Security Architecture

- **Server-side JWT validation:** Every protected NestJS route validates the Keycloak access token signature (via JWKS), issuer, expiry, and audience/client.
- **Role-Based Access Control (RBAC):** Only three roles are approved:
  - `ADMIN`
  - `TEACHER`
  - `STUDENT`
- **Answer-key isolation:** Correct answers owned by Team D are strictly excluded from student-facing DTOs and database projections during active examinations (Team G) and accessed only by authorized faculty (`TEACHER`/`ADMIN`) or server-side evaluation logic (Team H).
- **Result authorization:** Students can view only their own published results; unauthorized access returns `403 Forbidden`.
- **Secure submission & grading:** Examination submission and evaluation finalization run inside PostgreSQL transactions to prevent partial writes or double submissions.
- **Input validation & safe errors:** Validate all requests (Zod/DTO pipes) and return structured error payloads without leaking stack traces, SQL errors, or internal secrets.
- **CORS & Rate limiting:** Configure explicit `CORS_ORIGIN` and rate limits via environment variables.
- **Environment-based secrets:** All configuration comes from `.env` (never committed). `.env.example` holds placeholders only.

> Detailed security requirements (RBAC matrix, JWT rules, NestJS/Next.js hardening specs, DB least privilege, and exam-integrity controls) are maintained in [docs/SECURITY_STANDARDS.md](SECURITY_STANDARDS.md). Audit findings live in [docs/SECURITY_AUDIT.md](SECURITY_AUDIT.md).

---

## Approved Scope Boundary

- Build only the approved modules assigned to Teams A–J.
- Gamification elements or rankings may be implemented **only where explicitly approved**. Do not add unapproved XP, coins, streaks, or ranking formulas.

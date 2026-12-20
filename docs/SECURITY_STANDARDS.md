# Security Standards & Implementation Specifications

> **Implementation Status Notice:** This document defines mandatory security controls for **Phase 2–6 application development**. Because `apps/web` and `apps/api` are currently Phase 1 placeholders, backend guards, cookies, Helmet headers, rate limits, and Prisma constraints are **specifications (pending implementation)**, NOT active runtime protections yet.

---

## 1. Authentication vs. Authorization & Default-Deny Policy

- **Authentication (Who are you?):** Owned exclusively by **Keycloak** (OpenID Connect). Passwords, MFA (if later enabled), password hashing, and credential lifecycle live inside Keycloak — **never** duplicated in PostgreSQL.
- **Authorization (What can you do?):** Enforced server-side in **NestJS** (Team B guards + module ownership checks). Frontend checks improve UX only and **never** replace server-side authorization.
- **Default-Deny Policy:** Every API route is **protected and denied by default** unless explicitly decorated as public (e.g., `/api/v1/health`) AND granted explicit role permission.

### Approved Roles

- `ADMIN`
- `TEACHER`
- `STUDENT`

_(Canonical constant in `@sap/types`: `USER_ROLES`.)_

### Role-Based Access Control (RBAC) Matrix

| Module / Capability                   |          `ADMIN`           |                `TEACHER`                |                `STUDENT`                 |
| ------------------------------------- | :------------------------: | :-------------------------------------: | :--------------------------------------: |
| Dashboard (admin summary)             |           Allow            |                  Deny                   |                   Deny                   |
| Dashboard (teacher summary)           |      Optional (read)       |                  Allow                  |                   Deny                   |
| Dashboard (student summary)           |      Optional (read)       |                  Deny                   |             Allow (own only)             |
| User list / account status management |           Allow            |     Limited (assigned classes only)     |                   Deny                   |
| Profile view / edit                   |           Allow            |               Own profile               |      Own profile (non-role fields)       |
| Question Bank CRUD & answer keys      |           Allow            |        Allow (authorized scope)         |                 **Deny**                 |
| Assessment creation & configuration   |           Allow            |        Allow (authorized scope)         |                 **Deny**                 |
| Scheduling & assignment management    |           Allow            |        Allow (authorized scope)         |          View own assigned only          |
| Student examination attempt / submit  |          **Deny**          |                **Deny**                 | Allow (own assigned only, active window) |
| Evaluation & manual grading           |           Allow            |        Allow (authorized scope)         |                 **Deny**                 |
| Evaluation finalization               |           Allow            |        Allow (authorized scope)         |                 **Deny**                 |
| Published results                     |           Allow            |         Authorized classes only         |        Own published results only        |
| Unpublished evaluations / raw marks   |           Allow            |            Authorized scope             |                 **Deny**                 |
| Notifications                         | Own + manage announcements | Own + class announcements (if approved) |    Own notifications (read/mark read)    |

### JWT Validation Requirements (NestJS — Pending Phase 2)

Every protected API request must verify:

1. **Signature:** Verify against Keycloak JWKS (`KEYCLOAK_JWKS_URI`), cached with automatic key rotation. Reject `alg: none` and unexpected algorithms.
2. **Issuer (`iss`):** Must match `KEYCLOAK_ISSUER_URL` exactly.
3. **Audience (`aud` / `azp`):** Must match `KEYCLOAK_AUDIENCE` / approved client ID.
4. **Expiry (`exp`) & Not-Before (`nbf`):** Reject expired tokens immediately with minimal clock skew tolerance (e.g., `<= 30s`).
5. **Subject (`sub`):** Mapped to `UserProfile` / `RoleMapping` for resource-ownership checks (IDOR protection).
6. **Responses:**
   - Missing / invalid / expired token → `401 Unauthorized` (generic message, no token details echoed).
   - Valid token lacking required role or resource ownership → `403 Forbidden`.

---

## 2. Backend API Security Specification (NestJS — Pending Phase 2)

1. **DTO Validation & Mass-Assignment Protection:** Global `ValidationPipe` configured with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true` (or Zod validation pipe backed by `@sap/validators`). Reject unexpected properties.
2. **Request Payload Limits:** Enforce JSON/URL-encoded body size limit via `REQUEST_BODY_LIMIT_KB` (default `1024` KB).
3. **CORS Allowlist:** Explicit origin allowlist parsed from `CORS_ORIGIN`. Never use `*` when `credentials: true`.
4. **Rate Limiting:** Global `@nestjs/throttler` (using `RATE_LIMIT_TTL_SECONDS` and `RATE_LIMIT_MAX_REQUESTS`), with stricter limits on auth/token callbacks and exam submission endpoints.
5. **Secure HTTP Headers:** Apply `helmet` middleware (CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, HSTS in production behind HTTPS).
6. **Centralized Exception Handling:** Global exception filter returning standard JSON error shape (`statusCode`, `error`, `message`, `timestamp`, `path`). Never leak stack traces, SQL errors, file paths, or secret values.
7. **Parameterized Queries:** Use Prisma ORM typed query builders. Avoid `$queryRawUnsafe` / string concatenation.
8. **IDOR Protection:** Always verify that the authenticated user (`sub`) owns or is authorized for the requested resource ID (attempts, answers, profiles, notifications, results, teacher-owned assessments).
9. **API Versioning & Swagger Gating:** Prefix routes with `/api/v1`. Disable or gate Swagger UI in production (`SWAGGER_ENABLED=false`).
10. **Safe Logging:** Structured logger with redaction rules for `authorization`, `cookie`, `set-cookie`, `password`, `secret`, `token`, and database connection strings.

---

## 3. Database Security Specification (PostgreSQL + Prisma)

1. **Network Isolation:** Bound strictly to `127.0.0.1` in local Docker Compose. Never expose port `5432` to the public internet in staging/production; use private VPC/subnet networking and TLS (`sslmode=require`).
2. **Least-Privilege Roles:** Separate credentials in staging/production:
   - Migration/DDL role (CI/deploy only)
   - Runtime application role (`SELECT`, `INSERT`, `UPDATE`, `DELETE` only — no `SUPERUSER`, no `DROP TABLE`)
3. **Credentials & Secrets:** Supplied exclusively via environment variables / secret manager. Never commit `.env` or dump files.
4. **Constraints & Integrity:** Enforce foreign keys, unique constraints (e.g., one active/final attempt per student per policy, unique `(attemptId, questionId)` on answers), non-negative marks checks, and indexes.
5. **No Plaintext Passwords or Tokens:** Keycloak manages passwords; do not store raw OAuth/JWT tokens or passwords in PostgreSQL.
6. **Migration Governance:** Commit reviewed Prisma migrations only; coordinate shared schema changes via `.github/ISSUE_TEMPLATE/schema_change_request.md`.
7. **Backup & Restore:** Local development commands live in [infrastructure/postgres/README.md](../infrastructure/postgres/README.md). Production requires encrypted automated backups with periodic restore tests.

---

## 4. Examination & Assessment Security (Critical Controls)

Applies strictly to **Teams D, E, F, G, H, and I**:

1. **Zero Answer-Key Exposure:** Correct answers (`isCorrect`, answer-key references) must **never** be selected, serialized, or returned by any student-facing endpoint during an active examination (use dedicated student-safe DTO projections).
2. **Attempt & Assignment Isolation:** Students may access only examinations explicitly assigned to them and only their own `ExaminationAttempt` records.
3. **No Cross-Student Tampering:** Reject any attempt to read, update, or submit another student's answers or attempt (`403 Forbidden`).
4. **Server-Side Start & Time Validation:** Validate schedule window (`startTime <= now <= endTime`), assignment eligibility, and remaining duration on the **server**. Client countdown timers are for display only.
5. **Idempotent Transactional Submission:** Execute submission inside a Prisma `$transaction`. Reject edits to answers after submission and prevent duplicate submissions (`409 Conflict`).
6. **Server-Side Evaluation & Finalization:** Calculate objective scores, enforce question-wise mark bounds (`0 <= awarded <= maxMarks`), compute totals, and finalize evaluations strictly on the **server**.
7. **Immutable Marks for Students:** Students can never modify marks, feedback, evaluation status, or result publication status.
8. **Teacher Scope Enforcement:** Teachers may access and evaluate only assessments, schedules, and submissions within their authorized scope (department/course/assigned assessment).

---

## 5. Frontend Security Specification (Next.js — Pending Phase 2)

### Recommended Browser Authentication Flow (To Confirm Before Phase 2 Implementation)

**Recommended: Backend-for-Frontend (BFF) Session / HttpOnly Cookie Pattern**

- Next.js server/route handler or API gateway handles the Keycloak Authorization Code + PKCE exchange.
- Session/tokens are stored server-side or inside **`HttpOnly`, `Secure` (production), `SameSite=Lax`** cookies — **not** in `localStorage` or `sessionStorage`.
- Mitigates XSS token theft compared to storing raw JWTs in browser storage.
- Pair cookie-authenticated mutating requests with CSRF protection (`SameSite`, Origin check, and/or anti-CSRF token).

### Mandatory Frontend Rules

1. **No `localStorage` / `sessionStorage` tokens:** Avoid storing access/refresh tokens in JS-accessible browser storage.
2. **No untrusted HTML:** Never use `dangerouslySetInnerHTML`, `innerHTML`, or unsanitized HTML rendering with user/question/feedback content.
3. **Client + Server Validation:** Validate forms with React Hook Form + Zod (`@sap/validators`) for UX, while always treating backend validation as authoritative.
4. **UI Role Checks Are Not Security:** Hiding buttons/menus never secures an endpoint; backend RBAC guards always enforce access.
5. **No Secrets in `NEXT_PUBLIC_*`:** Only public non-secret configuration (app URL, API base URL, Keycloak public realm/client ID) may use the `NEXT_PUBLIC_` prefix. Enforced automatically by `scripts/validate-env.mjs`.
6. **Protected Pages & Session Expiry:** Redirect unauthenticated or expired sessions cleanly to login, clear cached TanStack Query data on logout (prevent shared-device data leaks), and show a generic access-denied view for `403`.

---

## 6. Secret Management (Local vs. Production)

- **Local:** Copy `.env.example` → `.env`, replace all `CHANGE_ME_*` placeholders, run `pnpm validate:env`. Never share `.env` over chat/email or commit it.
- **Production:** Inject secrets via a dedicated secret manager / platform secret store (e.g., GitHub Actions Secrets, cloud Secrets Manager, Vault) with `NODE_ENV=production`, `COOKIE_SECURE=true`, HTTPS-only URLs, explicit `CORS_ORIGIN`, `SWAGGER_ENABLED=false`, and minimum 16-character strong credentials. Validate with `node scripts/validate-env.mjs --production`.
- **Rotation:** Rotate credentials immediately on exposure or team handoff (see [SECURITY.md](../SECURITY.md)).

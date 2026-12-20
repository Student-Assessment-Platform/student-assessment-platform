# TEAM A — Dashboard & Navigation Management

## 1. Team Name

**TEAM A — Dashboard & Navigation Management**

## 2. Member Names

- Dhanusri P
- Kavya M
- Shahana S

## 3. Module Objective

Deliver the shared application navigation shell (sidebar, header, role-based navigation) and role-specific dashboards for `ADMIN`, `TEACHER`, and `STUDENT` users by aggregating summary data from relevant modules without duplicating their data.

## 4. Frontend Tasks

- Build administrator dashboard.
- Build teacher dashboard.
- Build student dashboard.
- Implement shared navigation shell.
- Implement sidebar and header.
- Display role-based summary cards.
- Display recent activity.
- Display upcoming assessments.
- Display dashboard charts.

## 5. Backend / API Tasks

- Develop dashboard summary APIs.
- Develop statistics APIs.
- Retrieve recent activity.
- Retrieve upcoming assessment information.
- Combine data from relevant modules based on the authenticated user's role.

## 6. Database Tasks

- Use activity records (`ActivityRecord`).
- Reference existing users, assessments, and results.
- Do not duplicate entities or data owned by other modules.

## 7. Required Dependencies

- **Team B:** Authentication context, protected navigation, JWT validation, and RBAC (`ADMIN`, `TEACHER`, `STUDENT`).
- **Team C:** User profile summary information.
- **Team E:** Assessment information.
- **Team F:** Upcoming scheduled assessments.
- **Team I:** Result summaries for dashboard cards/charts.

## 8. Files and Folders Owned

- `apps/web/src/features/dashboard/`
- `apps/api/src/modules/dashboard/`
- Shared shell coordination: `apps/web/src/components/` and `packages/ui/` (via PR review with affected teams)

## 9. API Contracts to Coordinate

- Document finalized endpoints in `docs/API_CONTRACTS.md` (proposed example: `GET /api/v1/dashboard/student`, plus teacher/admin equivalents).
- Coordinate read-only summary DTOs with Teams C, E, F, and I in `@sap/types`.

## 10. Expected Deliverables

- Working shared layout (sidebar, header, role-aware nav).
- Three role-scoped dashboard views (`ADMIN`, `TEACHER`, `STUDENT`).
- Backend summary/statistics endpoints returning role-scoped data.
- Shared activity-record model definition coordinated via Prisma governance.

## 11. Testing Requirements

- Unit tests (Vitest/Jest) for role-based dashboard aggregation and filtering.
- Verify students cannot access teacher/admin dashboard APIs (`403 Forbidden`).
- Playwright smoke tests for dashboard navigation per role once integrated.

## 12. Definition of Done

- All frontend, backend, and database tasks match approved scope.
- No duplicated module entities or unapproved gamification rules.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- API contracts and PR checklist completed; at least 1 peer review approved.

## 13. Git Branch

`feature/dashboard-navigation`

## 14. Integration Instructions

- Pull latest `main` regularly and coordinate shell changes with Teams B–J.
- Start UI work against agreed mock DTOs in `@sap/types` while upstream APIs are built.
- Submit changes strictly through a Pull Request from `feature/dashboard-navigation` into `main`.

## 15. Security Requirements (Mandatory)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md) (default-deny RBAC, no secrets in `NEXT_PUBLIC_*`, no `localStorage` tokens).
- **Security Responsibilities:** Enforce role-specific navigation and dashboard summary endpoints; clear cached dashboard data (TanStack Query) on logout.
- **Allowed Operations:** Read-only role-scoped aggregations; writing `ActivityRecord` references owned by Team A.
- **Prohibited Operations:** Returning admin/teacher metrics to `STUDENT`; duplicating data owned by other modules; relying on hidden sidebar links as authorization; rendering unsanitized HTML.
- **API Authorization:** Every dashboard endpoint enforces JWT validation + explicit role check (ADMIN, TEACHER, STUDENT).
- **Input Validation:** Reject unexpected query parameters and validate date-range/pagination inputs strictly on the server.
- **Security Testing & DoD:** Add negative tests verifying `STUDENT` gets `403` on teacher/admin dashboard routes; pass `pnpm security:check`.

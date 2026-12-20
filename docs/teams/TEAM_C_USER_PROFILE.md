# TEAM C — User & Profile Management

## 1. Team Name

**TEAM C — User & Profile Management**

## 2. Member Names

- Jophina Johnson
- Mathushri SK
- Princy Subhiksha B

## 3. Module Objective

Manage application-specific user profiles, student and teacher academic details, department/course associations, user search/filtering, and account-status management.

## 4. Frontend Tasks

- Student profile screens.
- Teacher profile screens.
- Administrator profile screens.
- Profile editing.
- User listing.
- User details.
- Search and filtering.
- Account-status views.

## 5. Backend / API Tasks

- Profile creation.
- Profile retrieval.
- Profile updating.
- User listing.
- User searching.
- Input validation.
- Account-status management.
- Role association.

## 6. Database Tasks

- Application user profiles (`UserProfile`).
- Student and teacher details (`StudentProfile`, `TeacherProfile`).
- Department associations.
- Course associations.
- Account status.
- Do not store Keycloak-managed passwords.

## 7. Required Dependencies

- **Team B:** Authentication guards, Keycloak subject ID (`sub`), and RBAC (`ADMIN`, `TEACHER`, `STUDENT`).

## 8. Files and Folders Owned

- `apps/web/src/features/users/`
- `apps/api/src/modules/users/`

## 9. API Contracts to Coordinate

- Proposed example: `GET /api/v1/users` (document finalized CRUD/search contracts in `docs/API_CONTRACTS.md`).
- Share user identifier and summary DTOs in `@sap/types` with **Team F** (assignment targets) and **Team A** (dashboard summaries).

## 10. Expected Deliverables

- Profile views/edit forms for all three roles.
- Admin user directory with search, filter, details, and account-status management.
- Validated backend CRUD/search APIs protected by Team B RBAC guards.
- Prisma models (`UserProfile`, `StudentProfile`, `TeacherProfile`) coordinated via Schema Change Request.

## 11. Testing Requirements

- Unit tests for profile validation, search filtering, and account-status transitions.
- Authorization tests confirming students cannot list/modify other users or change roles.

## 12. Definition of Done

- No duplicate passwords or conflicting auth records.
- Contracts published for Teams A and F.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/user-profile`

## 14. Integration Instructions

- **Priority Phase 2 team:** coordinate user ID format early with Teams B, F, and A.
- Submit changes via Pull Request from `feature/user-profile` into `main`.

## 15. Security Requirements (Mandatory)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** Prevent IDOR on profile read/update APIs; ensure users cannot self-assign roles or alter account status; mask sensitive fields in user listings.
- **Allowed Operations:** Manage UserProfile, StudentProfile, TeacherProfile, department/course links, and admin account-status updates.
- **Prohibited Operations:** Storing passwords in PostgreSQL; allowing `STUDENT` or `TEACHER` to list all users without authorization, escalate roles, or edit another user's profile.
- **API Authorization:** `ADMIN` manages all users/statuses; `TEACHER` accesses only authorized class/student summaries; `STUDENT` accesses only their own profile (non-role fields).
- **Input Validation:** Reject unexpected fields (`forbidNonWhitelisted` / strict Zod schema) to prevent mass-assignment (e.g., sneaking `role` or `status` into profile edit payloads).
- **Security Testing & DoD:** Tests verifying self-role-escalation and cross-user profile edits return `403`; pass `pnpm security:check`.

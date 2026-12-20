# TEAM B — Authentication & Authorization Management

## 1. Team Name

**TEAM B — Authentication & Authorization Management**

## 2. Member Names

- Dharini SR
- Steni Grace M
- Suji C

## 3. Module Objective

Provide secure, centralized identity integration with **Keycloak (OpenID Connect)**, server-side JWT validation, session handling, and Role-Based Access Control (`ADMIN`, `TEACHER`, `STUDENT`) for all 10 modules.

## 4. Frontend Tasks

- Login screen.
- Logout functionality.
- Authentication states (loading, authenticated, unauthenticated).
- Access-denied screens.
- Protected navigation helpers/wrappers.
- Registration or password recovery **only if enabled by the project**.

## 5. Backend / API Tasks

- Integrate Keycloak using OpenID Connect.
- Validate authentication tokens (JWT signature via JWKS, issuer, expiry).
- Implement session handling.
- Implement Role-Based Access Control (`ADMIN`, `TEACHER`, `STUDENT`).
- Implement authorization guards and decorators for protected APIs.

## 6. Database Tasks

- Use Keycloak exclusively for identity and password management.
- Store application-specific user references and role mappings (`RoleMapping`) in PostgreSQL when required.
- **Never** store duplicate passwords or hashes in PostgreSQL.

## 7. Required Dependencies

- **Keycloak** running via `infrastructure/docker-compose.yml` (realm `student-assessment`).
- Environment variables configured from `.env.example` (no hardcoded secrets).

## 8. Files and Folders Owned

- `apps/web/src/features/authentication/`
- `apps/api/src/modules/authentication/`
- Shared guard/decorator coordination: `apps/api/src/common/` (with cross-team review)

## 9. API Contracts to Coordinate

- Publish authenticated user context contract and RBAC guard usage guide for all teams (A–J).
- Align role constants with `USER_ROLES` (`ADMIN`, `TEACHER`, `STUDENT`) in `@sap/types`.

## 10. Expected Deliverables

- Keycloak realm setup documentation updates (`infrastructure/keycloak/`).
- Reusable NestJS JWT validation & RBAC guards.
- Frontend login/logout/auth-state/access-denied screens and protected route helpers.
- `RoleMapping` Prisma model (if required) coordinated via `docs/DATABASE_DESIGN.md`.

## 11. Testing Requirements

- Unit tests verifying valid tokens, expired tokens, missing tokens (`401`), and wrong roles (`403`).
- Verify students cannot access `ADMIN` or `TEACHER` routes.
- Verify no credentials, client secrets, or tokens are logged or committed.

## 12. Definition of Done

- Keycloak OIDC flow verified locally end-to-end.
- All guards documented so Teams A and C–J can protect endpoints consistently.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/authentication-authorization`

## 14. Integration Instructions

- **Priority Phase 2 team:** merge foundational auth contracts and guards to `main` early so other teams can integrate safely.
- Submit changes via Pull Request from `feature/authentication-authorization` into `main`.

## 15. Security Requirements (Mandatory)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md) (Keycloak owns identity/passwords; default-deny policy).
- **Security Responsibilities:** Implement JWKS signature verification, issuer (iss), audience (ud), expiry (exp), and
  bf validation; enforce reusable RBAC guards; implement HttpOnly/Secure/SameSite cookie session strategy (recommended BFF pattern — confirm before coding).
- **Allowed Operations:** Keycloak OIDC integration, JWT validation, RoleMapping management (no passwords).
- **Prohibited Operations:** Storing passwords or password hashes in PostgreSQL; storing JWTs/refresh tokens in `localStorage`; logging tokens, cookies, or client secrets; accepting `alg: none` tokens; disabling CSRF protections for cookie-authenticated endpoints.
- **API Authorization:** Missing/invalid/expired tokens return `401`; insufficient role returns `403`.
- **Input Validation:** Strictly validate redirect URIs/callback URLs (prevent open redirects) and reject unexpected auth payload fields.
- **Security Testing & DoD:** Unit tests for valid, missing, tampered, wrong-issuer, wrong-audience, and expired tokens plus role-denial checks; pass `pnpm security:check`.

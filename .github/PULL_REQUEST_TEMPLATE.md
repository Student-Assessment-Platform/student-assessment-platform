## Summary

<!-- Briefly describe what this pull request changes and why. -->

## Team & Branch

- **Team:** <!-- e.g., Team D — Question Bank Management -->
- **Source Branch:** <!-- e.g., feature/question-bank -->
- **Target Branch:** `main`
- **Related Issue(s):** <!-- e.g., Closes #12 -->

## Changes Made

-
-

## Screenshots / Demo

<!-- Attach screenshots for UI changes (or write N/A for backend/docs-only PRs). -->

## Testing Performed

- [ ] `pnpm format:check` passes
- [ ] `pnpm lint` passes
- [ ] `pnpm typecheck` passes
- [ ] `pnpm test` passes (and new unit tests added where applicable)
- [ ] `pnpm build` passes
- [ ] Manual verification steps documented below:

<!-- Describe manual checks performed -->

## Security & Governance Checklist

- [ ] No passwords, secrets, tokens, API keys, or `.env` files are committed.
- [ ] Changes stay strictly within the approved project scope (no unapproved features or gamification rules).
- [ ] Correct answers / answer keys are **never** exposed to students during an active examination.
- [ ] Protected API routes enforce Keycloak JWT validation and RBAC (`ADMIN`, `TEACHER`, `STUDENT`).
- [ ] No duplicate database entities were created; any shared Prisma schema changes were coordinated with owning teams.
- [ ] API endpoints match `docs/API_CONTRACTS.md` (or contract updates are included and reviewed).
- [ ] This PR does not modify another team's module without their review.

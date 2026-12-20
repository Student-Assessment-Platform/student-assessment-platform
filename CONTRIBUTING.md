# Contributing Guide

Thank you for contributing to the **Student Assessment Platform**. With 10 teams (28 students) collaborating in one monorepo, consistent conventions keep integration smooth and conflict-free.

---

## 1. Before You Start

1. Read [docs/TEAM_ALLOCATION.md](docs/TEAM_ALLOCATION.md) and your team's individual guide under `docs/teams/`.
2. Complete [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) and verify `pnpm verify:env` passes.
3. Read [docs/MODULE_DEPENDENCIES.md](docs/MODULE_DEPENDENCIES.md), [docs/API_CONTRACTS.md](docs/API_CONTRACTS.md), and [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md) before writing code.

---

## 2. Branching & Pull Request Rules

1. `main` is the **protected integration branch**. Never commit or push directly to `main`.
2. Work **only** on your team's assigned feature branch (see [docs/DEVELOPMENT_WORKFLOW.md](docs/DEVELOPMENT_WORKFLOW.md)).
3. Do **not** force-push shared branches or delete another team's branch.
4. Keep your branch up to date with `main` regularly using `git fetch origin` and merging or rebasing carefully (never force-push a shared branch without team coordination).
5. Open a Pull Request into `main` using `.github/PULL_REQUEST_TEMPLATE.md`:
   - Include a clear summary of changes.
   - Link the related issue (`Closes #<number>`).
   - Provide testing evidence and screenshots for UI changes.
   - Confirm every security and governance checkbox.
6. Require at least **one peer review** before merging where supported.
7. All CI checks (format, lint, typecheck, unit tests, build, compose config) must pass before merging.

---

## 3. Code & Module Ownership Boundaries

- Build frontend module code inside `apps/web/src/features/<your-module>/`.
- Build backend module code inside `apps/api/src/modules/<your-module>/`.
- Do **not** edit another team's module directory without coordinating and requesting their review.
- Coordinate shared layout/navigation changes with **Team A**.
- Coordinate authentication guards, JWT validation, and RBAC changes with **Team B**.
- Coordinate changes to `packages/types`, `packages/validators`, `packages/api-client`, or `packages/ui` via PR review with affected teams.

---

## 4. API & Database Coordination

- **API contracts:** Use REST conventions under `/api/v1`. Open an **API Contract Request** issue before introducing or changing cross-team endpoints.
- **Database schema:** Do not duplicate entities owned by another team. Open a **Schema Change Request** issue before modifying shared Prisma models or adding cross-module foreign keys.
- Never store passwords managed by Keycloak in PostgreSQL.

---

## 5. Security & Scope Rules

- **No secrets:** Never commit `.env`, passwords, client secrets, tokens, certificates, or API keys.
- **No answer-key leakage:** Correct answers must **never** be returned to `STUDENT` users during an active examination.
- **RBAC:** Enforce `ADMIN`, `TEACHER`, and `STUDENT` authorization on the server side — UI hiding alone is never sufficient.
- **Approved scope only:** Do not invent unapproved features, XP/coins/streaks, or ranking formulas.

---

## 6. Commit Message Convention

Use [Conventional Commits](https://www.conventionalcommits.org/) scoped to your module:

```text
<type>(<scope>): <short imperative description>
```

Examples:

- `feat(question-bank): add category filter validation`
- `fix(examination): prevent duplicate submission requests`
- `docs(api-contracts): document evaluation finalization endpoint`
- `test(evaluation): add objective scoring unit tests`
- `chore(ci): update pnpm cache key`

---

## 7. Local Pre-PR Checklist

Run from the repository root before pushing:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

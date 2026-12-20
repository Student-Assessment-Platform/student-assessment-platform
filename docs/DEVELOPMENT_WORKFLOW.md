# Development Workflow & Git Governance

## Branch Strategy

`main` is the **protected integration branch**. Every team works exclusively on its assigned feature branch:

| Team | Module                                    | Official Branch                        |
| ---- | ----------------------------------------- | -------------------------------------- |
| A    | Dashboard & Navigation Management         | `feature/dashboard-navigation`         |
| B    | Authentication & Authorization Management | `feature/authentication-authorization` |
| C    | User & Profile Management                 | `feature/user-profile`                 |
| D    | Question Bank Management                  | `feature/question-bank`                |
| E    | Assessment Creation & Configuration       | `feature/assessment-creation`          |
| F    | Assessment Scheduling & Assignment        | `feature/assessment-scheduling`        |
| G    | Student Examination Management            | `feature/student-examination`          |
| H    | Evaluation & Grading Management           | `feature/evaluation-grading`           |
| I    | Results & Performance Analytics           | `feature/results-analytics`            |
| J    | Notification & Announcement Management    | `feature/notifications-announcements`  |

---

## Core Git Rules

1. **No direct pushes to `main`.** All changes enter `main` via Pull Request.
2. **Work only on your team's assigned branch.**
3. **Never force-push (`git push --force`)** shared branches.
4. **Never delete another team's branch.**
5. Pull latest `main` into your team branch regularly to minimize merge conflicts:
   ```bash
   git fetch origin
   git merge origin/main
   ```
6. Commit small, focused changes with Conventional Commits (`feat(scope): ...`, `fix(scope): ...`, `docs(scope): ...`, `test(scope): ...`, `chore(scope): ...`).

---

## Pull Request Procedure

1. Verify all checks locally:
   ```bash
   pnpm format:check
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm build
   ```
2. Push your team branch to `origin` and open a Pull Request targeting `main`.
3. Complete every section of `.github/PULL_REQUEST_TEMPLATE.md` (summary, changes, related issue, tests, screenshots for UI, and security/governance checklist).
4. Request **at least 1 peer review** (and review from any affected team if touching shared files, contracts, or Prisma models).
5. Confirm all GitHub Actions CI checks pass (`Format, Lint, Typecheck, Test & Build`, `Secret Scan, Env Schema & Dependency Audit`, `Validate Docker Compose Config`, and `CodeQL Static Analysis`).
6. Wait for approval and merge via GitHub PR UI (prefer **Squash and merge** or agreed department merge strategy).

---

## Automated Quality Checks (GitHub Actions)

Workflow files: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) and [`.github/workflows/codeql.yml`](../.github/workflows/codeql.yml)

Runs on every PR to `main` and push to `main`:

- Dependency installation (`pnpm install --frozen-lockfile --ignore-scripts`)
- Formatting check (`pnpm format:check`)
- Linting (`pnpm lint`)
- TypeScript type check (`pnpm typecheck`)
- Unit tests (`pnpm test`)
- Build verification (`pnpm build`)
- Static secret scan (`pnpm security:secrets`)
- Environment template validation (`pnpm validate:env -- --example`)
- Dependency vulnerability audit (`pnpm security:audit`)
- Docker Compose config validation (`docker compose --env-file .env.example -f infrastructure/docker-compose.yml config --quiet`)
- CodeQL static analysis (`javascript-typescript`, `security-extended`, also scheduled weekly)

> **Future Integration Testing Note:** CI currently requires **no GitHub secrets or running external services**. When integration tests against PostgreSQL and Keycloak are added in Phase 6, configure dedicated test service containers and document required environment variables here.

---

## Recommended Repository Protection Settings (GitHub Admin Only)

Repository administrators should configure on `main` after the initial bootstrap commit is pushed:

- Require a pull request before merging (minimum 1 approving review; dismiss stale approvals recommended).
- Require status checks to pass (`Format, Lint, Typecheck, Test & Build`, `Secret Scan, Env Schema & Dependency Audit`, `Validate Docker Compose Config`, `Analyze (javascript-typescript)`).
- Block force pushes and branch deletions.
- Restrict direct pushes to `main`.
- Enable **Secret scanning**, **Push protection**, **Dependabot alerts & security updates**, and **Private vulnerability reporting**.
- Once GitHub teams and usernames are finalized, copy `.github/CODEOWNERS.example` to `.github/CODEOWNERS` and fill in verified team handles.

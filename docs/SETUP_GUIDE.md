# Setup Guide (Windows & Local Development)

This guide walks Windows developers through setting up the **Student Assessment Platform** locally.

---

## 1. Prerequisites

| Tool               | Required Version                     | Notes                                                                |
| ------------------ | ------------------------------------ | -------------------------------------------------------------------- |
| **Git**            | Latest 2.x                           | Includes Git Bash; recommended to avoid space-containing clone paths |
| **Node.js**        | `>= 20.x` (22 LTS recommended)       | Includes Corepack                                                    |
| **pnpm**           | `10.12.1` (pinned in `package.json`) | Enable via Corepack                                                  |
| **Docker Desktop** | Latest (with WSL 2 backend)          | Runs PostgreSQL and Keycloak locally                                 |
| **VS Code**        | Latest (recommended)                 | Install ESLint, Prettier, and Prisma extensions                      |

---

## 2. Clone the Repository

Choose a path **without spaces** to avoid tool path quirks on Windows (e.g., `C:\dev\student-assessment-platform` or `E:\student-assessment-platform`):

```powershell
git clone https://github.com/Student-Assessment-Platform/student-assessment-platform.git
cd student-assessment-platform
```

Check out your team's assigned branch (once created on GitHub):

```powershell
git fetch origin
git checkout <your-team-branch>
```

---

## 3. Configure Git Line Endings (Windows)

The repository includes `.gitattributes` to enforce LF line endings for code, Markdown, and YAML. Confirm Git handles it cleanly:

```powershell
git config --global core.autocrlf input
```

---

## 4. Enable `pnpm` via Corepack

Open **PowerShell** (run as Administrator only if `corepack enable` reports a permission error writing to `Program Files\nodejs`):

```powershell
corepack enable
corepack prepare pnpm@10.12.1 --activate
pnpm -v
```

If PowerShell blocks `pnpm.ps1` with an execution-policy error, run for the current user:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

---

## 5. Install Workspace Dependencies

From the repository root:

```powershell
pnpm install
```

---

## 6. Configure Environment Variables

Copy `.env.example` to `.env`:

```powershell
Copy-Item .env.example .env
```

Open `.env` and replace every `CHANGE_ME_*` value with a local-only development value. **Never commit `.env` to Git.**

---

## 7. Verify Your Local Environment

```powershell
pnpm verify:env
```

Fix any `[FAIL]` items reported before starting services.

---

## 8. Start PostgreSQL & Keycloak (Docker Compose)

Make sure **Docker Desktop** is running, then run from the repository root:

```powershell
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d
docker compose --env-file .env -f infrastructure/docker-compose.yml ps
```

- **PostgreSQL:** `localhost:5432` (or `POSTGRES_PORT` from `.env`) — see [infrastructure/postgres/README.md](../infrastructure/postgres/README.md)
- **Keycloak:** `http://localhost:8080` (or `KEYCLOAK_PORT` from `.env`) — see [infrastructure/keycloak/README.md](../infrastructure/keycloak/README.md)

To stop services:

```powershell
docker compose --env-file .env -f infrastructure/docker-compose.yml down
```

---

## 9. Configure Keycloak Realm (Local Dev)

Follow [infrastructure/keycloak/README.md](../infrastructure/keycloak/README.md) to create:

- Realm: `student-assessment`
- Realm roles: `ADMIN`, `TEACHER`, `STUDENT`
- Clients: `assessment-web` (public PKCE) and `assessment-api` (API validation)

---

## 10. Running Frontend, Backend & Quality Checks

Currently (Phase 1 foundation), `apps/web` and `apps/api` contain structural placeholders rather than running Next.js/NestJS servers. Once Phase 2 scaffolds the apps:

- Frontend (`apps/web`): `pnpm --filter @sap/web dev` (default `http://localhost:3000`)
- Backend (`apps/api`): `pnpm --filter @sap/api dev` (default `http://localhost:4000/api/v1`)

Available checks today:

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

---

## 11. Common Windows Troubleshooting

- **`pnpm : File ... cannot be loaded because running scripts is disabled`** → Run `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`.
- **`corepack enable` access denied** → Run PowerShell once as Administrator, or use `npm install -g pnpm@10.12.1`.
- **Docker Compose fails with missing env vars** → Confirm you created `.env` from `.env.example` and pass `--env-file .env`.
- **Port 5432 or 8080 already in use** → Stop any conflicting local PostgreSQL/service or adjust `POSTGRES_PORT` / `KEYCLOAK_PORT` in `.env` (and update `DATABASE_URL` / Keycloak URLs accordingly).

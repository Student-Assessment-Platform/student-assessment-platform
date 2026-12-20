# Security Audit Report (Phase 1 Foundation)

- **Audit Date:** 2026-12-20
- **Scope:** Local monorepo foundation at `E:\student assesment\student-assessment-platform`
- **Important Note:** `apps/web` and `apps/api` are currently structural placeholders. No runtime authentication, API guards, or database protections are active yet.

---

## Findings Summary

| ID        | Severity     | Area                      | Finding                                                                                                                                                                                                                             | Fix / Status                                                                                                                                                                                      |
| --------- | ------------ | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SA-01** | **Critical** | Supply Chain              | `vitest@3.2.7` pulled vulnerable transitive `tinypool <= 2.1.0` / `< 2.1.2` (`GHSA-5gmw-xhrv-c9v3`, `GHSA-85c8-ppgw-ccpr` — prototype pollution gadgets to RCE).                                                                    | **Fixed** — Upgraded `vitest` to `^4.1.12` (verified via `pnpm audit`).                                                                                                                           |
| **SA-02** | **Moderate** | Supply Chain              | `vitest@3.2.7` and `@vitest/mocker` affected by path traversal & manual mock code injection (`GHSA-82fw-gwwq-j7x9`, `GHSA-qxg6-89mg-rqv8`).                                                                                         | **Fixed** — Resolved by upgrading `vitest` to `^4.1.12`.                                                                                                                                          |
| **SA-03** | **High**     | Infrastructure            | `infrastructure/docker-compose.yml` bound PostgreSQL (`5432`) and Keycloak (`8080`) on all interfaces (`0.0.0.0`), exposing dev services on local/campus Wi-Fi.                                                                     | **Fixed** — Bound both ports strictly to `127.0.0.1`, added `security_opt: [no-new-privileges:true]`, and added dedicated `sap_internal` bridge network.                                          |
| **SA-04** | **Medium**   | Infrastructure            | Keycloak 26 container used deprecated `KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD` env vars instead of `KC_BOOTSTRAP_ADMIN_USERNAME` / `KC_BOOTSTRAP_ADMIN_PASSWORD`.                                                               | **Fixed** — Updated Compose mappings and Keycloak README.                                                                                                                                         |
| **SA-05** | **Medium**   | Supply Chain              | No `.npmrc` to enforce `engine-strict`, `strict-peer-dependencies`, `audit-level`, or explicit lifecycle script controls (`esbuild@0.28.2` postinstall warning).                                                                    | **Fixed** — Added hardened `.npmrc` with `ignore-scripts=true` and `pnpm.onlyBuiltDependencies: []` after verifying `esbuild`'s `install.js` is unnecessary for current workspace execution.      |
| **SA-06** | **Medium**   | CI / Actions              | `.github/workflows/ci.yml` pinned actions by mutable major tags (`@v4`) rather than immutable commit SHAs, lacked `persist-credentials: false`, timeouts, secret scanning, env schema validation, and dependency audit.             | **Fixed** — Pinned actions to verified commit SHAs, added `persist-credentials: false`, `timeout-minutes`, and dedicated `security-checks` job.                                                   |
| **SA-07** | **Medium**   | Static Analysis / Updates | Missing CodeQL static analysis workflow and Dependabot update configuration.                                                                                                                                                        | **Fixed** — Added `.github/workflows/codeql.yml` and `.github/dependabot.yml`.                                                                                                                    |
| **SA-08** | **Medium**   | Secret Protection         | Missing automated env validator (`validate-env.mjs`) and static secret scanner (`scan-secrets.mjs`). `.gitignore` lacked rules for `.pfx`, `.jks`, `.keystore`, `credentials.json`, `*realm-export*.json`, SQL dumps, and SSH keys. | **Fixed** — Tightened `.gitignore`, added `scripts/validate-env.mjs` (rejects secrets in `NEXT_PUBLIC_*`, weak prod secrets, HTTP in prod, wildcard CORS in prod) and `scripts/scan-secrets.mjs`. |
| **SA-09** | **Medium**   | Governance                | Missing root `SECURITY.md` (responsible disclosure / secret compromise playbook) and `.github/CODEOWNERS.example` template.                                                                                                         | **Fixed** — Created `SECURITY.md` and `.github/CODEOWNERS.example` (no invented usernames).                                                                                                       |
| **SA-10** | **Low**      | Maintenance               | `eslint@9.39.5` logged a deprecation notice during installation.                                                                                                                                                                    | **Fixed** — Upgraded `eslint` and `@eslint/js` to `^10.x` (supported by `typescript-eslint@8.76.0`).                                                                                              |
| **SA-11** | **High**     | Runtime (Pending)         | No live Keycloak OIDC integration, JWT guard, RBAC enforcement, DTO validation, rate limiting, CORS middleware, Helmet headers, or HttpOnly cookie flow exist yet.                                                                  | **Pending Phase 2** — Specified in `docs/SECURITY_STANDARDS.md` and all 10 team guides.                                                                                                           |
| **SA-12** | **High**     | Exam Integrity (Pending)  | No active runtime code enforces answer-key exclusion, IDOR prevention, transactional submission, or server-side grading yet.                                                                                                        | **Pending Phase 3–4** — Mandatory controls documented in `docs/SECURITY_STANDARDS.md` and Teams D–I guides.                                                                                       |
| **SA-13** | **Medium**   | GitHub Admin (Manual)     | Branch protection on `main`, GitHub Secret Scanning + Push Protection, Dependabot alerts, Private Vulnerability Reporting, and team permissions are not configured yet.                                                             | **Requires GitHub Admin Action** — Listed in `docs/SECURITY_IMPLEMENTATION_REPORT.md`.                                                                                                            |

---

## `esbuild` Build Script Investigation

During Phase 1 `pnpm install`, pnpm printed:

> `Ignored build scripts: esbuild.`

Inspection of `node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/install.js` confirmed:

- The script (`postinstall: node install.js`) verifies/selects the platform-specific `@esbuild/*` native binary (already delivered via optionalDependencies) or downloads a fallback binary if missing.
- Vitest ran cleanly **without** allowing `esbuild`'s lifecycle script to execute.
- **Decision:** Keep lifecycle scripts disabled by default (`.npmrc`: `ignore-scripts=true`, `package.json`: `"pnpm": { "onlyBuiltDependencies": [] }`). Do **not** blindly approve build scripts. Future tools that genuinely require a postinstall/generate step (such as `prisma` in Phase 2, if needed) must be individually reviewed before allowlisting.

---

## Remaining Risks

1. **Zero runtime protections today** — Documentation and CI cannot prevent runtime bugs once application code is written; every PR in Phases 2–6 must include automated authorization and security tests.
2. **Manual GitHub controls pending** — Until branch protection, secret scanning, and push protection are enabled by an organization admin, `main` remains unprotected remotely.
3. **Local `.env` hygiene** — Developers must keep real local passwords out of Git and never share `.env` files in chat/email.

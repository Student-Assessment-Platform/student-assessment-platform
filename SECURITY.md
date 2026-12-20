# Security Policy

## Supported Scope

This policy applies to the **Student Assessment Platform** monorepo (`Student-Assessment-Platform/student-assessment-platform`).

> **Phase 1 Status:** This repository currently contains the monorepo foundation, configuration, CI checks, and governance specifications. Next.js, NestJS, and Prisma runtime services are pending Phase 2 implementation.

---

## Reporting a Vulnerability (Responsible Disclosure)

**Do NOT open a public GitHub issue for security vulnerabilities.**

Public issues expose details such as:

- Exposed credentials, tokens, API keys, or `.env` files
- Authentication or RBAC bypasses
- Assessment answer-key leaks during active examinations
- Unauthorized access to another student's answers, attempts, or results
- Injection, XSS, CSRF, IDOR, or prototype pollution vulnerabilities

### How to Report

1. Contact the **Project Coordinator / Repository Administrator** directly via the department's private communication channel (or use GitHub **Private Vulnerability Reporting** once enabled by the administrator under _Security → Advisories → Report a vulnerability_).
2. Provide:
   - Affected module, team, branch, or commit SHA
   - Steps to reproduce (use synthetic/test data only — never real student data)
   - Potential impact (especially confidentiality of answer keys, marks, or user profiles)
   - Suggested remediation, if known
3. Allow reasonable time for triage, remediation, and verification before disclosing details publicly.

---

## If a Secret Is Accidentally Committed

1. **Assume the secret is compromised immediately.** Deleting it in a later commit does **not** remove it from Git history.
2. Rotate/revoke the exposed password, token, or client secret immediately in Keycloak, PostgreSQL, or the issuing provider.
3. Notify the repository administrator privately to coordinate remediation and history cleanup if necessary.
4. Confirm `.gitignore` covers the file path and run `pnpm security:secrets` before pushing again.

---

## Core Security Expectations for All Contributors

- Enforce **default-deny** access control on all protected API routes (`ADMIN`, `TEACHER`, `STUDENT`).
- Keep user identities and passwords exclusively inside **Keycloak**.
- Never expose assessment answer keys to students during an active examination.
- Never store secrets in `NEXT_PUBLIC_*` variables, source code, tests, logs, or Docker Compose files.
- Submit all changes via reviewed Pull Requests to protected `main`.

# @sap/api (Backend Application Foundation)

Planned stack: **Node.js, NestJS, TypeScript, REST API, Swagger/OpenAPI, Keycloak (OIDC/JWT/RBAC), PostgreSQL, Prisma ORM**.

> This is a clean structural foundation. NestJS controllers, services, and Prisma models have intentionally **not** been implemented yet so each team can follow agreed API and database contracts without conflicts.

## Directory Layout

- `prisma/` — Shared Prisma schema and migrations governance (see [prisma/README.md](./prisma/README.md))
- `src/common/` — Shared guards, decorators, filters, interceptors, pipes
- `src/config/` — Environment & configuration loaders
- `src/modules/` — One folder per team module:
  - `dashboard/` — Team A
  - `authentication/` — Team B
  - `users/` — Team C
  - `question-bank/` — Team D
  - `assessments/` — Team E
  - `scheduling/` — Team F
  - `examination/` — Team G
  - `evaluation/` — Team H
  - `results/` — Team I
  - `notifications/` — Team J

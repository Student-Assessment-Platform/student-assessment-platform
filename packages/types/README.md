# @sap/types

Shared TypeScript types and contract definitions used by `apps/web`, `apps/api`, and sibling packages.

## Governance

- Only add types approved in [API Contracts](../../docs/API_CONTRACTS.md) and [Database Design](../../docs/DATABASE_DESIGN.md).
- Do not duplicate entity definitions owned by another team.
- Never expose answer-key fields in student-facing examination DTO types.
- Currently exports only the approved RBAC role constants (`ADMIN`, `TEACHER`, `STUDENT`).

# Prisma ORM Governance Placeholder

This directory will host the shared `schema.prisma`, `migrations/`, and seed scripts once the teams finalize entity relationships in [DATABASE_DESIGN.md](../../../docs/DATABASE_DESIGN.md).

## Mandatory Rules

1. **No duplicate entities** — Check the entity ownership matrix in `docs/DATABASE_DESIGN.md` before proposing any model.
2. **Coordinate schema changes** — Open a **Schema Change Request** issue (`.github/ISSUE_TEMPLATE/schema_change_request.md`) before altering models owned by another team.
3. **Never store passwords** — Identity credentials and passwords belong exclusively to Keycloak.
4. **Protect answer keys** — Correct-answer references (`Question` / `AnswerOption`) must never be serialized into student active-examination queries or API responses.
5. **Use migrations** — All committed schema changes must include reviewed Prisma migrations; never edit committed migrations retroactively.
6. **Use transactions** — Examination submission and evaluation finalization must execute inside database transactions.
7. **Authoritative evaluations** — Finalized evaluation records from Team H are the single source of truth for results in Team I.

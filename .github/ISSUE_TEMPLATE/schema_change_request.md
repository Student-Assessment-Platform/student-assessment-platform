---
name: Schema Change Request
about: Coordinate a PostgreSQL / Prisma schema change across teams
title: '[SCHEMA] '
labels: database
assignees: ''
---

## Requesting Team

## Entity / Model Affected

<!-- Must match entity ownership in docs/DATABASE_DESIGN.md -->

## Owning Team

## Proposed Change

<!-- Describe new model, fields, relations, indexes, or constraints. -->

## Impact on Other Teams

<!-- Tag affected upstream/downstream teams. -->

## Governance Checklist

- [ ] No duplicate entity owned by another team is introduced.
- [ ] No Keycloak-managed passwords are stored in PostgreSQL.
- [ ] Foreign keys and indexes are specified.
- [ ] Answer-key fields remain protected from student active-examination queries.
- [ ] Migration impact is reviewed.

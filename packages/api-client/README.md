# @sap/api-client

Shared typed REST API client consumed by `apps/web` (for use with TanStack Query).

## Governance

- Base URL comes from `NEXT_PUBLIC_API_BASE_URL` (default `/api/v1`).
- Never hardcode hostnames, tokens, or secrets.
- Add client methods only after agreeing on endpoint contracts in [API Contracts](../../docs/API_CONTRACTS.md).

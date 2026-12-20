# @sap/web (Frontend Application Foundation)

Planned stack: **Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, Zod**.

> This is a clean structural foundation. Application routes and UI components have intentionally **not** been implemented yet so each team can build inside its assigned module without merge conflicts.

## Directory Layout

- `src/app/` — Next.js App Router pages & layouts (coordinated with Team A & Team B)
- `src/components/` — Shared app-level components (layout, sidebar, header)
- `src/features/` — One folder per team module:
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
- `src/hooks/` — Shared React hooks
- `src/lib/` — Shared utilities (query client, auth helpers, formatting)
- `src/services/` — API service integrations (using `@sap/api-client`)
- `src/types/` — App-local UI types (prefer `@sap/types` for shared contracts)

# Module Dependencies & Integration Sequence

Dependencies must remain **acyclic** (no circular dependencies between backend modules or database layers).

---

## Integration Diagram

```mermaid
flowchart TD
    B["Team B: Auth & RBAC (Keycloak/OIDC)"]
    C["Team C: Users & Profiles"]
    D["Team D: Question Bank"]
    E["Team E: Assessments"]
    F["Team F: Scheduling & Assignment"]
    G["Team G: Student Examination"]
    H["Team H: Evaluation & Grading"]
    I["Team I: Results & Analytics"]
    J["Team J: Notifications & Announcements"]
    A["Team A: Dashboard & Navigation"]

    B --> C
    B --> D
    B --> E
    B --> F
    B --> G
    B --> H
    B --> I
    B --> J
    B --> A

    D --> E
    E --> F
    C --> F
    F --> G
    E --> G
    G --> H
    E --> H
    D --> H
    H --> I

    E --> J
    F --> J
    G --> J
    I --> J

    C --> A
    E --> A
    F --> A
    I --> A
```

---

## Dependency Rules

| Team                       | Depends On (Upstream)          | Consumed By (Downstream)               | Cross-Team Coordination                                                                                    |
| -------------------------- | ------------------------------ | -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Team B** (Auth)          | Keycloak                       | All teams (A–J)                        | Publish JWT guard, user context DTO, and role decorator first.                                             |
| **Team C** (Users)         | Team B                         | Team F, Team A                         | Agree on `UserProfile` / `StudentProfile` / `TeacherProfile` identifiers early.                            |
| **Team D** (Question Bank) | Team B                         | Team E, Team H                         | Provide separate read interfaces: faculty/evaluation (with answer key) vs. student-safe (no answer key).   |
| **Team E** (Assessments)   | Team B, Team D                 | Team F, Team G, Team H, Team J, Team A | Freeze assessment configuration shape (duration, marks, passing marks, status).                            |
| **Team F** (Scheduling)    | Team B, Team C, Team E         | Team G, Team J, Team A                 | Define schedule window and assignment eligibility contracts.                                               |
| **Team G** (Examination)   | Team B, Team E, Team F         | Team H, Team J                         | Ensure submission payload and attempt status are immutable once submitted; never query/return answer keys. |
| **Team H** (Evaluation)    | Team B, Team D, Team E, Team G | Team I                                 | Finalized evaluation is the **single authoritative source** for scores.                                    |
| **Team I** (Results)       | Team B, Team H                 | Team J, Team A                         | Expose only published results to students; aggregate strictly from finalized evaluations.                  |
| **Team J** (Notifications) | Team B, events from E/F/G/I    | End users (UI)                         | Consume agreed domain events/contracts rather than tightly coupling to internal module tables.             |
| **Team A** (Dashboard)     | Team B, C, E, F, I             | End users (UI shell)                   | Aggregate read-only summaries via public module service/API contracts.                                     |

---

## Circular Dependency Prevention

1. Downstream modules may call upstream module services/APIs; upstream modules must **never** import downstream modules.
2. **Team J** reacts to events (scheduling, assessment, examination, result) via defined event contracts or internal dispatchers — upstream modules should not depend on notification UI or delivery internals.
3. **Team A** is a read-only aggregation layer and navigation shell; business modules must not depend on Team A's dashboard services.
4. During early phases, frontend teams may use agreed mock data shaped by `@sap/types` while backend endpoints are under development.

---

## Recommended Implementation Phases

1. **Phase 1 — Foundation:** Repository audit, architecture, documentation, GitHub workflow, shared configuration _(current phase)_.
2. **Phase 2 — Core Platform:** Team B (auth foundation), Team C (user management), Team A (shared UI/navigation shell), shared Prisma database foundation.
3. **Phase 3 — Authoring & Scheduling:** Team D (Question Bank), Team E (Assessment Creation), Team F (Assessment Scheduling).
4. **Phase 4 — Exam & Grading:** Team G (Student Examination), Team H (Evaluation & Grading).
5. **Phase 5 — Insights & Integration:** Team I (Results & Analytics), Team J (Notifications & Announcements), Team A (Dashboard data integration).
6. **Phase 6 — Hardening:** Integration testing (Playwright/Jest/Vitest), security testing, bug fixing, deployment preparation.

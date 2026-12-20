# TEAM I — Results & Performance Analytics

## 1. Team Name

**TEAM I — Results & Performance Analytics**

## 2. Member Names

- Ajeestheen M
- Sakthi S
- Vishnu Ram M

## 3. Module Objective

Publish and visualize authorized assessment results, scorecards, subject-wise performance, and assessment history strictly from finalized evaluation data owned by Team H.

## 4. Frontend Tasks

- Results listing.
- Student scorecards.
- Assessment history.
- Subject-wise performance views.
- Performance charts.
- Class performance comparisons.
- Rankings **only if explicitly approved**.

## 5. Backend / API Tasks

- Result retrieval (strictly role- and ownership-scoped).
- Result publication.
- Performance aggregation.
- Statistics APIs.
- Rankings **only if explicitly approved** (do not invent unapproved ranking formulas).
- Student assessment history.
- Class assessment history.

## 6. Database Tasks

- Use finalized evaluation data (`Evaluation` from Team H) as the **authoritative source**.
- Store result publication and history references (`ResultPublication`) where required.
- Enforce role-based result access; never duplicate grading logic or raw answer-key data.

## 7. Required Dependencies

- **Team B:** Authentication and RBAC (`ADMIN`, `TEACHER`, `STUDENT`).
- **Team H:** Finalized `Evaluation` records.

## 8. Files and Folders Owned

- `apps/web/src/features/results/`
- `apps/api/src/modules/results/`

## 9. API Contracts to Coordinate

- Proposed example: `GET /api/v1/results` (finalize in `docs/API_CONTRACTS.md`).
- Share summary/result DTOs with **Team A** (dashboards) and result-published event payloads with **Team J** (notifications).

## 10. Expected Deliverables

- Results listing, student scorecards, history, subject-wise and class performance views/charts.
- Role-scoped result publication, retrieval, and analytics APIs.
- `ResultPublication` Prisma model referencing finalized Team H evaluations.

## 11. Testing Requirements

- Unit tests for aggregation accuracy and unpublished-result gating.
- Security tests confirming students can view **only their own published results** (never unpublished evaluations or another student's results).

## 12. Definition of Done

- Authoritative source is strictly Team H's finalized evaluation data.
- No unapproved ranking formulas, XP, coins, or streaks.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/results-analytics`

## 14. Integration Instructions

- Coordinate finalized evaluation shape with **Team H**, summary cards with **Team A**, and publication notifications with **Team J**.
- Submit changes via Pull Request from `feature/results-analytics` into `main`.

## 15. Security Requirements (Mandatory — Critical Exam Integrity)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** Read strictly from **finalized Team H Evaluation records**. Enforce ownership checks so students see **only their own published results** and never unpublished marks or peer scores.
- **Allowed Operations:** Authorized result publication (ResultPublication), role-scoped retrieval, and approved analytics aggregations.
- **Prohibited Operations:** Allowing students to modify marks/status, access unpublished results, or view another student's scorecard; exposing class-level PII to students; inventing unapproved ranking formulas, XP, coins, or streaks.
- **API Authorization:** `ADMIN` accesses all results; `TEACHER` accesses only authorized classes/assessments; `STUDENT` accesses only own published records.
- **Input Validation:** Reject unauthorized filter parameters (e.g., studentId override by a STUDENT) and validate pagination/export parameters.
- **Security Testing & DoD:** Tests confirming unpublished results and other students' records return `403`/`404`; pass `pnpm security:check`.

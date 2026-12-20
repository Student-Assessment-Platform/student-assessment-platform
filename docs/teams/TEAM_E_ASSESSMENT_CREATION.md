# TEAM E — Assessment Creation & Configuration

## 1. Team Name

**TEAM E — Assessment Creation & Configuration**

## 2. Member Names

- Bhuvaneswari K
- Dhanya Sri G
- Laksanya R

## 3. Module Objective

Enable faculty and administrators to create, configure, preview, and manage the lifecycle of assessments by selecting questions from Team D's Question Bank.

## 4. Frontend Tasks

- Assessment dashboard.
- Create assessment forms.
- Edit assessment forms.
- Question selection (integrated with Team D).
- Instructions editor.
- Duration configuration.
- Total marks and passing marks configuration.
- Assessment preview.

## 5. Backend / API Tasks

- Assessment CRUD APIs.
- Question association.
- Configuration validation (e.g., passing marks <= total marks, positive duration).
- Assessment lifecycle management.
- Assessment status management.

## 6. Database Tasks

- Assessment records (`Assessment`).
- Selected-question associations (`AssessmentQuestion`).
- Instructions, duration, marks, and assessment status.
- Integration with Question Bank (`Question` FK references — do not duplicate questions).

## 7. Required Dependencies

- **Team B:** Authentication and RBAC (`ADMIN` / `TEACHER`).
- **Team D:** Question Bank records and read APIs.

## 8. Files and Folders Owned

- `apps/web/src/features/assessments/`
- `apps/api/src/modules/assessments/`

## 9. API Contracts to Coordinate

- Proposed examples: `GET /api/v1/assessments`, `POST /api/v1/assessments` (finalize in `docs/API_CONTRACTS.md`).
- Share assessment configuration & status DTOs with **Team F** (scheduling), **Team G** (exam runtime), **Team H** (evaluation), **Team J** (events), and **Team A** (dashboard).

## 10. Expected Deliverables

- Assessment creation/editing/preview UI with question selection.
- Backend CRUD, association, validation, and lifecycle status APIs.
- Prisma models (`Assessment`, `AssessmentQuestion`) referencing Team D's questions.

## 11. Testing Requirements

- Unit tests for marks/duration validation and lifecycle status transitions.
- Authorization tests blocking `STUDENT` access to assessment authoring APIs.

## 12. Definition of Done

- Questions are referenced via foreign keys (not duplicated).
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- API contracts and PR checklist completed; peer-reviewed.

## 13. Git Branch

`feature/assessment-creation`

## 14. Integration Instructions

- Coordinate event/status updates needed by **Team F**, **Team G**, **Team H**, **Team J**, and **Team A**.
- Submit changes via Pull Request from `feature/assessment-creation` into `main`.

## 15. Security Requirements (Mandatory — Critical Exam Integrity)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** Enforce teacher authorization scope on assessments; ensure assessment previews for faculty never leak through student APIs; prevent unauthorized modification of active/published assessments.
- **Allowed Operations:** Authorized `ADMIN` / `TEACHER` CRUD on Assessment and AssessmentQuestion, lifecycle transitions, and FK references to Team D questions.
- **Prohibited Operations:** Duplicating Question entities or answer keys; allowing `STUDENT` to create, edit, delete, or preview unpublished assessments; allowing teachers to modify assessments outside their authorized scope.
- **API Authorization:** All authoring/configuration endpoints require `ADMIN` or authorized `TEACHER` role + ownership/scope check.
- **Input Validation:** Enforce passingMarks <= totalMarks, positive duration, valid status transitions, and strict DTO allowlists on the server.
- **Security Testing & DoD:** Tests verifying `STUDENT` gets `403`, cross-teacher edits are blocked, and invalid marks/lifecycle transitions are rejected; pass `pnpm security:check`.

# TEAM F — Assessment Scheduling & Assignment

## 1. Team Name

**TEAM F — Assessment Scheduling & Assignment**

## 2. Member Names

- Ashwin Kumar S
- Praveenraj R
- Tamilarasu T

## 3. Module Objective

Manage examination calendars, scheduling windows, deadlines, and student/class assignments with validation, eligibility checks, and conflict detection.

## 4. Frontend Tasks

- Calendar view.
- Scheduling screens.
- Schedule editing.
- Student assignment views.
- Class assignment views.
- Upcoming examination lists.
- Deadline information.

## 5. Backend / API Tasks

- Scheduling APIs.
- Assignment APIs.
- Date and time validation (UTC storage, clear timezone handling).
- Student eligibility checks.
- Availability checks.
- Schedule conflict handling.

## 6. Database Tasks

- Schedules (`AssessmentSchedule`).
- Assignments (`AssessmentAssignment`).
- Start and end times.
- Assigned classes and students.
- Schedule status.
- Integration with Assessment (Team E) and User (Team C) modules via foreign keys.

## 7. Required Dependencies

- **Team B:** Authentication and RBAC.
- **Team C:** Student/class user references.
- **Team E:** Published/ready `Assessment` records.

## 8. Files and Folders Owned

- `apps/web/src/features/scheduling/`
- `apps/api/src/modules/scheduling/`

## 9. API Contracts to Coordinate

- Proposed example: `GET /api/v1/schedules` (finalize in `docs/API_CONTRACTS.md`).
- Expose student-eligible schedule lookup for **Team G**, upcoming exams summary for **Team A**, and schedule/deadline event payloads for **Team J**.

## 10. Expected Deliverables

- Calendar, scheduling/editing UI, assignment views, and upcoming/deadline listings.
- Validated scheduling and assignment APIs with conflict detection.
- Prisma models (`AssessmentSchedule`, `AssessmentAssignment`) referencing Teams C and E.

## 11. Testing Requirements

- Unit tests for date/time range validation, overlapping schedule detection, and student eligibility checks.
- Authorization tests ensuring students can only view their own assigned schedules.

## 12. Definition of Done

- No duplicate user or assessment entities.
- Conflict and eligibility logic covered by automated tests.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/assessment-scheduling`

## 14. Integration Instructions

- Coordinate event payloads for assignment/reminder triggers with **Team J** and active-window checks with **Team G**.
- Submit changes via Pull Request from `feature/assessment-scheduling` into `main`.

## 15. Security Requirements (Mandatory — Critical Exam Integrity)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** Validate all schedule windows (startTime < endTime) in UTC on the server; enforce student eligibility and assignment integrity so unassigned students cannot access an examination.
- **Allowed Operations:** Authorized `ADMIN` / `TEACHER` CRUD on AssessmentSchedule and AssessmentAssignment; student read-only access to their own assigned upcoming exams.
- **Prohibited Operations:** Allowing students to self-assign to restricted assessments, view other students' assignments, or bypass schedule start/end windows; trusting client-supplied timestamps for eligibility.
- **API Authorization:** Write routes restricted to `ADMIN` / authorized `TEACHER`; student list endpoint strictly filters by authenticated sub.
- **Input Validation:** Reject invalid UTC date ranges, past-window scheduling (unless explicitly approved), overlapping conflicts, and unexpected payload properties.
- **Security Testing & DoD:** Tests confirming unassigned students cannot view/access schedules and teachers cannot schedule outside their authorized scope; pass `pnpm security:check`.

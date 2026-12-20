# TEAM G — Student Examination Management

## 1. Team Name

**TEAM G — Student Examination Management**

## 2. Member Names

- Harini L
- Mithra R

## 3. Module Objective

Deliver a reliable, distraction-free, secure examination-taking experience for students — including countdown timing, mark-for-review, autosave, and transactional submission — without ever exposing correct answers during an active examination.

## 4. Frontend Tasks

- Student examination listing.
- Examination instructions screen.
- Examination start flow.
- Question display.
- Answer selection.
- Question navigation.
- Countdown timer.
- Mark for review.
- Autosave status indicator.
- Answer review screen.
- Examination submission flow.

## 5. Backend / API Tasks

- Retrieve assigned examinations.
- Retrieve examination questions (**student-safe DTO only — no answer keys**).
- Start examination attempts.
- Save and update answers.
- Track attempts.
- Autosave responses.
- Secure examination submission (transactional, idempotent/prevents post-submit edits).

## 6. Database Tasks

- Examination attempts (`ExaminationAttempt`).
- Student answers (`StudentAnswer`).
- Timestamps.
- Submission status.
- **Never** expose or query correct-answer fields during an active examination.

## 7. Required Dependencies

- **Team B:** Authentication and RBAC (`STUDENT` role for taking exams).
- **Team E:** Assessment configuration (duration, instructions, marks, questions).
- **Team F:** Assignments and active schedule window eligibility.

## 8. Files and Folders Owned

- `apps/web/src/features/examination/`
- `apps/api/src/modules/examination/`

## 9. API Contracts to Coordinate

- Proposed examples:
  - `POST /api/v1/examinations/attempts`
  - `PUT /api/v1/examinations/attempts/:id/answers`
  - `POST /api/v1/examinations/attempts/:id/submit`
- Coordinate submitted attempt & answer handoff contract with **Team H** (Evaluation) and submission events with **Team J** (Notifications).

## 10. Expected Deliverables

- Complete student exam workflow UI (listing, instructions, live exam with timer/review/autosave, review, submit).
- Transactional backend attempt/answer/submission APIs.
- Prisma models (`ExaminationAttempt`, `StudentAnswer`) with proper constraints and indexes.

## 11. Testing Requirements

- Unit tests for attempt eligibility, autosave updates, post-submit lock, and duplicate submission prevention.
- **Mandatory security test:** verify no response during an active examination contains `isCorrect` or any answer-key field, and students cannot access another student's attempt.

## 12. Definition of Done

- Submission runs inside a database transaction and locks further answer updates.
- Zero answer-key exposure verified by tests.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/student-examination`

## 14. Integration Instructions

- Consume only the student-safe question contract from **Team D** / **Team E**.
- Coordinate submission handoff format with **Team H** before finalizing.
- Submit changes via Pull Request from `feature/student-examination` into `main`.

## 15. Security Requirements (Mandatory — Critical Exam Integrity)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** Treat every active examination operation as security-critical:
  - **Never** expose correct answers during an active examination.
  - Students access **only** their own assigned examinations and attempts.
  - Students **cannot** read or modify another student's answers or submission (strict IDOR checks).
  - Validate exam start, active window, and remaining time **server-side** (countdown timer is UI-only).
  - Execute submission inside a **Prisma transaction**, preventing duplicate (409 Conflict) or post-submission edits.
- **Allowed Operations:** Start/resume own assigned ExaminationAttempt, save/autosave own StudentAnswer while active, submit own attempt once.
- **Prohibited Operations:** Querying/returning isCorrect or answer keys; accepting client-calculated scores, timestamps, or status overrides; allowing ADMIN/TEACHER to submit as a student.
- **API Authorization:** Strict `STUDENT` role + assignment eligibility + attempt ownership (ttempt.studentId === currentUser) on every attempt/answer/submit route.
- **Input Validation:** Validate question membership (answer must belong to the attempt's assessment), allowed option IDs, and reject unexpected fields.
- **Security Testing & DoD:** Tests verifying zero answer-key leakage, cross-student access returns `403`, expired-window writes fail, and duplicate/post-submit edits fail; pass `pnpm security:check`.

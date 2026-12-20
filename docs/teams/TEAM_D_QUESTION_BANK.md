# TEAM D — Question Bank Management

## 1. Team Name

**TEAM D — Question Bank Management**

## 2. Member Names

- Harshini T
- Kavya C
- Sowmya G

## 3. Module Objective

Build a secure, searchable Question Bank supporting question authoring, options, categories, difficulty levels, and marks — while strictly protecting correct-answer references from unauthorized access.

## 4. Frontend Tasks

- Question listing.
- Question preview.
- Create questions.
- Edit questions.
- Delete questions.
- MCQ options management.
- Categories.
- Difficulty levels.
- Marks.
- Search and filtering.

## 5. Backend / API Tasks

- Question CRUD APIs.
- Question retrieval.
- Option management.
- Categorization.
- Difficulty validation.
- Marks validation.
- Search functionality.

## 6. Database Tasks

- Questions (`Question`).
- Answer options (`AnswerOption`).
- Categories (`QuestionCategory`).
- Difficulty levels.
- Marks.
- Correct-answer references.
- Protect correct answers from unauthorized access.

## 7. Required Dependencies

- **Team B:** Authentication and RBAC (`ADMIN` / `TEACHER` only for authoring and answer-key views).

## 8. Files and Folders Owned

- `apps/web/src/features/question-bank/`
- `apps/api/src/modules/question-bank/`

## 9. API Contracts to Coordinate

- Proposed examples: `GET /api/v1/questions`, `POST /api/v1/questions` (finalize in `docs/API_CONTRACTS.md`).
- Provide **two distinct read contracts**:
  1. Faculty/evaluation view (includes answer keys — `TEACHER`/`ADMIN`/Team H evaluation only).
  2. Student-safe view (**zero** answer-key fields — for Team G active exams).

## 10. Expected Deliverables

- Complete question CRUD UI with preview, MCQ options, category/difficulty/marks, and search/filtering.
- Validated backend APIs enforcing role checks and answer-key protection.
- Prisma models (`Question`, `AnswerOption`, `QuestionCategory`) with indexes and constraints.

## 11. Testing Requirements

- Unit tests for difficulty, marks, and option validation.
- Security tests confirming `STUDENT` requests cannot access question-bank authoring endpoints or receive `isCorrect` flags.

## 12. Definition of Done

- Correct answers are strictly protected at query and DTO levels.
- Shared types published in `@sap/types` for Teams E and H.
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- PR checklist completed and peer-reviewed.

## 13. Git Branch

`feature/question-bank`

## 14. Integration Instructions

- Coordinate Question Bank read interfaces with **Team E** (selection) and **Team H** (evaluation) before freezing schemas.
- Submit changes via Pull Request from `feature/question-bank` into `main`.

## 15. Security Requirements (Mandatory — Critical Exam Integrity)

- **Standard:** Follow [docs/SECURITY_STANDARDS.md](../SECURITY_STANDARDS.md).
- **Security Responsibilities:** **Correct answers (isCorrect, answer keys) must NEVER be exposed through student-facing APIs during active examinations.** Provide dedicated faculty/evaluation vs. student-safe DTOs and Prisma select projections.
- **Allowed Operations:** Authorized `ADMIN` / `TEACHER` CRUD on Question, AnswerOption, and QuestionCategory; server-side read access for Team H evaluation.
- **Prohibited Operations:** Returning isCorrect or explanation/answer keys in student-safe contracts; allowing `STUDENT` access to question-bank authoring endpoints; rendering untrusted HTML in question prompts/options.
- **API Authorization:** Strict `ADMIN` / `TEACHER` authorization on all authoring and answer-key routes; scope teachers to authorized departments/courses.
- **Input Validation:** Validate difficulty, non-negative/positive marks, option uniqueness, and expected schema fields; reject unexpected properties.
- **Security Testing & DoD:** Automated tests asserting `STUDENT` receives `403` on authoring routes and student-safe DTOs contain zero answer-key properties; pass `pnpm security:check`.

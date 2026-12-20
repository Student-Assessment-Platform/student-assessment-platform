# Database Design & Ownership Governance

- **Database:** PostgreSQL
- **ORM:** Prisma (`apps/api/prisma/`)

> **Important:** The entities listed below are **proposed entities**. Relevant teams must validate and refine fields, relations, and constraints before implementing `schema.prisma` and initial migrations.

---

## Proposed Entity Ownership Matrix

| Entity                 | Owning Team | Key Relationships / Notes                                                                                                         |
| ---------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `RoleMapping`          | **Team B**  | Maps Keycloak subject (`sub`) / app user reference to approved roles (`ADMIN`, `TEACHER`, `STUDENT`). Never stores passwords.     |
| `UserProfile`          | **Team C**  | Core application profile linked to Keycloak identity ID, account status, and role association.                                    |
| `StudentProfile`       | **Team C**  | Student-specific academic metadata (department/course associations); references `UserProfile`.                                    |
| `TeacherProfile`       | **Team C**  | Teacher-specific academic metadata (department associations); references `UserProfile`.                                           |
| `QuestionCategory`     | **Team D**  | Categories/subjects for organizing questions.                                                                                     |
| `Question`             | **Team D**  | Prompt, type, difficulty, marks, category ref; answer-key data protected from student exam queries.                               |
| `AnswerOption`         | **Team D**  | Choices for objective questions including correctness flag (`isCorrect`), strictly filtered out for students during active exams. |
| `Assessment`           | **Team E**  | Title, instructions, duration, total marks, passing marks, lifecycle status.                                                      |
| `AssessmentQuestion`   | **Team E**  | Join table linking `Assessment` and `Question` (order, marks override if agreed).                                                 |
| `AssessmentSchedule`   | **Team F**  | Start/end windows and schedule status referencing `Assessment`.                                                                   |
| `AssessmentAssignment` | **Team F**  | Links `AssessmentSchedule` to assigned classes/students (`UserProfile`/`StudentProfile`).                                         |
| `ExaminationAttempt`   | **Team G**  | Student attempt record, timestamps, submission status; references `AssessmentSchedule` / `StudentProfile`.                        |
| `StudentAnswer`        | **Team G**  | Saved/autosaved student responses referencing `ExaminationAttempt` and `Question`.                                                |
| `Evaluation`           | **Team H**  | Evaluation record, final score, feedback, status; authoritative source for results.                                               |
| `QuestionEvaluation`   | **Team H**  | Question-wise awarded marks and remarks referencing `Evaluation` and `StudentAnswer`/`Question`.                                  |
| `ResultPublication`    | **Team I**  | Publication status and release metadata referencing finalized `Evaluation`.                                                       |
| `Notification`         | **Team J**  | User-specific notification records, delivery status, read status, timestamps.                                                     |
| `Announcement`         | **Team J**  | Broadcast announcements and target audience/recipient references.                                                                 |
| `ActivityRecord`       | **Team A**  | Lightweight activity feed references to existing users, assessments, and results (no duplicated entity data).                     |

---

## Mandatory Database Rules

1. **No duplicate entities:** Every domain entity has exactly one owning team. Other modules reference it by foreign key or service call.
2. **Foreign keys & indexes:** Define explicit foreign keys, unique constraints, and indexes for high-frequency queries (e.g., `(attemptId, questionId)`, `(studentId, status)`, `(recipientId, readAt)`).
3. **Keycloak separation:** Never store user passwords, hashes, or Keycloak secrets in PostgreSQL.
4. **Answer-key protection:** Never select or return `AnswerOption.isCorrect` (or any answer-key field) in student active-examination queries.
5. **Authoritative evaluations:** `Evaluation` records finalized by Team H are the single source of truth for scores and Team I results.
6. **Transactions:** Use Prisma `$transaction` for examination submission (locking attempt + finalizing timestamps/status) and evaluation finalization (saving question scores + total score + status).
7. **Migrations:** Commit Prisma migrations for every schema change. Never edit a migration that has already been merged to `main`.
8. **Cross-team schema changes:** Open a **Schema Change Request** issue (`.github/ISSUE_TEMPLATE/schema_change_request.md`) before altering models owned by another team.
9. **Least-privilege DB access & backups:** See [docs/SECURITY_STANDARDS.md](SECURITY_STANDARDS.md) and [infrastructure/postgres/README.md](../infrastructure/postgres/README.md).

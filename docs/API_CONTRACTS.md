# API Contracts Governance

All backend endpoints follow REST conventions, are versioned under `/api/v1`, and will be documented interactively with **Swagger / OpenAPI** once `apps/api` is implemented.

> **Important:** The example endpoints below are **proposed illustrations**, not finalized contracts. Teams must confirm actual endpoints using an **API Contract Request** issue (`.github/ISSUE_TEMPLATE/api_contract_request.md`) before coding integrations.

---

## Conventions

- **Base prefix:** `/api/v1`
- **Naming:** Plural kebab-case nouns (e.g., `/api/v1/assessments`, `/api/v1/question-bank` or `/api/v1/questions`). Avoid verbs in paths except for clear state transitions (e.g., `POST /submit`).
- **Format:** `application/json` (UTF-8), ISO 8601 UTC timestamps (`2026-12-20T09:30:00Z`).
- **Auth:** `Authorization: Bearer <Keycloak JWT>` on all protected routes.
- **Shared contracts:** Mirror agreed request/response types in `@sap/types` and validation schemas in `@sap/validators`.

---

## Standard Error Response Format

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "details": [],
  "timestamp": "2026-12-20T09:30:00Z",
  "path": "/api/v1/questions"
}
```

Standard HTTP status codes: `200`, `201`, `204`, `400` (validation), `401` (unauthenticated), `403` (unauthorized role/ownership), `404` (not found), `409` (conflict/duplicate/already submitted), `429` (rate limit), `500` (unexpected server error without stack traces).

---

## Proposed Endpoint Examples (Pending Team Agreement)

| Method | Path                                                    | Purpose                                            | Owning Team | Status   |
| ------ | ------------------------------------------------------- | -------------------------------------------------- | ----------- | -------- |
| `GET`  | `/api/v1/dashboard/student`                             | Role-scoped student dashboard summary              | Team A      | Proposed |
| `GET`  | `/api/v1/users`                                         | List/search user profiles                          | Team C      | Proposed |
| `GET`  | `/api/v1/questions`                                     | List/filter questions                              | Team D      | Proposed |
| `POST` | `/api/v1/questions`                                     | Create question                                    | Team D      | Proposed |
| `GET`  | `/api/v1/assessments`                                   | List assessments                                   | Team E      | Proposed |
| `POST` | `/api/v1/assessments`                                   | Create assessment                                  | Team E      | Proposed |
| `GET`  | `/api/v1/schedules`                                     | List schedules and assignments                     | Team F      | Proposed |
| `POST` | `/api/v1/examinations/attempts`                         | Start an examination attempt                       | Team G      | Proposed |
| `PUT`  | `/api/v1/examinations/attempts/:id/answers`             | Save/autosave student answer                       | Team G      | Proposed |
| `POST` | `/api/v1/examinations/attempts/:id/submit`              | Submit an examination attempt                      | Team G      | Proposed |
| `GET`  | `/api/v1/evaluations/dashboard`                         | Evaluation dashboard summary (role/scope-scoped)   | Team H      | Proposed |
| `GET`  | `/api/v1/evaluations/submissions`                       | List submitted attempts queued for grading         | Team H      | Proposed |
| `GET`  | `/api/v1/evaluations/:id`                               | Faculty answer-review view (answer keys protected) | Team H      | Proposed |
| `POST` | `/api/v1/evaluations/attempts/:attemptId/auto-evaluate` | Run server-side objective auto-evaluation          | Team H      | Proposed |
| `PUT`  | `/api/v1/evaluations/:id/questions/:questionId/grade`   | Save manual marks and remarks for a question       | Team H      | Proposed |
| `PUT`  | `/api/v1/evaluations/:id/feedback`                      | Save plain-text overall evaluation feedback        | Team H      | Proposed |
| `POST` | `/api/v1/evaluations/:id/finalize`                      | Transactionally lock and finalize an evaluation    | Team H      | Proposed |
| `GET`  | `/api/v1/evaluations/:id/finalized`                     | Authoritative finalized DTO for Team I             | Team H      | Proposed |
| `GET`  | `/api/v1/results`                                       | Retrieve published results (role-scoped)           | Team I      | Proposed |
| `GET`  | `/api/v1/notifications`                                 | Retrieve user notifications                        | Team J      | Proposed |

---

## Endpoint Documentation Template

Copy this section for each finalized endpoint agreed by teams:

```markdown
### <METHOD> /api/v1/<path>

- **Owning Team:** Team <X>
- **Purpose:** <brief description>
- **Authentication Required:** Yes / No
- **Required Role(s):** `ADMIN` | `TEACHER` | `STUDENT`
- **Request Body / Query Params:** <schema or JSON example>
- **Response Body (`200`/`201`):** <schema or JSON example>
- **Validation Rules:** <list rules>
- **Error Responses:** `400`, `401`, `403`, `404`, `409`
- **Security Notes:** <e.g., confirm no answer-key exposure or cross-student access>
```

---

## Governance Rules

1. Do not invent conflicting paths across modules.
2. Never return correct answers (`isCorrect`, answer keys) on any `STUDENT` active-examination endpoint.
3. Never expose admin or teacher endpoints to the `STUDENT` role.
4. Breaking changes require updating `@sap/types`, `@sap/api-client`, and notifying all consuming teams via PR review.

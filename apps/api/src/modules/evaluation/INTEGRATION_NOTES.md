# Team H — Integration Status & Adapter Handoff Notes

As of the current branch state (`feature/evaluation-grading`), upstream branches for Teams B, D, E, G, and I are identical to `origin/main` (Phase 1 placeholders with no implemented modules yet).

Team H therefore isolates all external dependencies behind typed NestJS port tokens in `evaluation.types.ts` and uses documented mock adapters until those teams merge their code:

| Team                       | Port Token / Contract                                              | Current Binding                                                                                  | Swap Action When Team Merges                                                                                                           |
| -------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| **Team B** (Auth & RBAC)   | `AUTH_TOKEN_VERIFIER`                                              | `KeycloakJwtVerifier` (`jose` JWKS validation of `iss`, `aud`, `exp`, `nbf`, `sub`, realm roles) | Replace with Team B's shared NestJS `JwtAuthGuard` / `RolesGuard`                                                                      |
| **Team D** (Question Bank) | `QUESTION_BANK_PORT`                                               | `MockQuestionBankAdapter`                                                                        | Bind Team D's **faculty/server-side** question read service (must include `isCorrect` / `referenceAnswer`; never use student-safe DTO) |
| **Team E** (Assessments)   | `ASSESSMENT_PORT`                                                  | `MockAssessmentAdapter`                                                                          | Bind Team E's assessment config + `ownerTeacherIds` scope read service                                                                 |
| **Team G** (Examination)   | `EXAMINATION_PORT`                                                 | `MockExaminationAdapter`                                                                         | Bind Team G's immutable submitted `ExaminationAttempt` + `StudentAnswer` read service                                                  |
| **Team I** (Results)       | `FinalizedEvaluationDto` (`GET /api/v1/evaluations/:id/finalized`) | Live endpoint returning finalized records only (`409` if unfinalized)                            | Team I consumes this DTO or `EvaluationService.getFinalizedEvaluationForResults()` as the single authoritative score source            |

## Prisma Persistence Switching

- Set `USE_PRISMA_EVALUATION=true` and `DATABASE_URL=<postgres url>` to bind `PrismaEvaluationRepository` against PostgreSQL.
- Without `USE_PRISMA_EVALUATION=true`, `EvaluationModule` binds `InMemoryEvaluationRepository` so standalone unit/HTTP tests run without a database.
- Schema owns **only** `Evaluation` and `QuestionEvaluation` (`apps/api/prisma/schema.prisma`).

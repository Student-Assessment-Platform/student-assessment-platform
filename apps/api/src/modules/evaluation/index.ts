export { EvaluationModule } from './evaluation.module.js';
export { EvaluationController } from './evaluation.controller.js';
export { EvaluationService } from './evaluation.service.js';
export {
  computeEvaluationTotals,
  gradeObjectiveQuestion,
  isObjectiveQuestionType,
  roundScore,
  validateAwardedMarks,
} from './evaluation.scoring.js';
export { PrismaEvaluationRepository } from './evaluation.repository.js';
export {
  InMemoryEvaluationRepository,
  MockAssessmentAdapter,
  MockExaminationAdapter,
  MockQuestionBankAdapter,
} from './evaluation.adapters.js';
export type {
  AssessmentEvaluationContract,
  AssessmentEvaluationPort,
  AuthenticatedActor,
  AuthTokenVerifierPort,
  EvaluationRepositoryPort,
  ExaminationEvaluationPort,
  FacultyQuestionContract,
  FacultyQuestionOption,
  QuestionBankEvaluationPort,
  SubmittedAnswerContract,
  SubmittedAttemptContract,
} from './evaluation.types.js';

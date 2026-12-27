import type {
  EvaluationQuestionType,
  EvaluationRecord,
  EvaluationStatus,
  QuestionEvaluationRecord,
  QuestionEvaluationSource,
  UserRole,
} from '@sap/types';

/**
 * Authenticated user context supplied by Team B's Keycloak JWT / RBAC guard.
 * Never trust role or userId values from request bodies or query strings.
 */
export interface AuthenticatedActor {
  sub: string;
  roles: UserRole[];
  displayName?: string;
}

/**
 * Team D (Question Bank) faculty/server-side question contract WITH answer keys.
 * NEVER expose this shape on any STUDENT endpoint.
 */
export interface FacultyQuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface FacultyQuestionContract {
  id: string;
  prompt: string;
  questionType: EvaluationQuestionType;
  maxMarks: number;
  options: FacultyQuestionOption[];
  referenceAnswer: string | null;
}

/**
 * Team E (Assessments) contract required by Team H for scoring and ownership checks.
 */
export interface AssessmentEvaluationContract {
  id: string;
  title: string;
  ownerTeacherIds: string[];
  totalMarks: number;
  passingMarks: number;
  questions: Array<{
    questionId: string;
    orderIndex: number;
    maxMarksOverride: number | null;
  }>;
}

/**
 * Team G (Student Examination) immutable submitted attempt contract.
 */
export interface SubmittedAnswerContract {
  id: string;
  questionId: string;
  selectedOptionIds: string[];
  textAnswer: string | null;
  answeredAt: string;
}

export interface SubmittedAttemptContract {
  id: string;
  assessmentId: string;
  studentId: string;
  studentDisplayName: string;
  studentIdentifier: string;
  status: 'IN_PROGRESS' | 'SUBMITTED';
  submittedAt: string | null;
  answers: SubmittedAnswerContract[];
}

export interface AuthTokenVerifierPort {
  verifyBearerToken(token: string): Promise<AuthenticatedActor>;
}

export interface QuestionBankEvaluationPort {
  getQuestionsForEvaluation(questionIds: string[]): Promise<Map<string, FacultyQuestionContract>>;
}

export interface AssessmentEvaluationPort {
  getAssessmentById(assessmentId: string): Promise<AssessmentEvaluationContract | null>;
  listAccessibleAssessments(actor: AuthenticatedActor): Promise<AssessmentEvaluationContract[]>;
}

export interface ExaminationEvaluationPort {
  getAttemptById(attemptId: string): Promise<SubmittedAttemptContract | null>;
  listSubmittedAttempts(assessmentIds: string[]): Promise<SubmittedAttemptContract[]>;
}

export interface CreateEvaluationInput {
  attemptId: string;
  assessmentId: string;
  studentId: string;
  evaluatorId: string;
  status: EvaluationStatus;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxTotalMarks: number;
  passingMarks: number;
  questionEvaluations: Array<{
    questionId: string;
    studentAnswerId: string | null;
    maxMarks: number;
    awardedMarks: number | null;
    isCorrect: boolean | null;
    requiresManualReview: boolean;
    source: QuestionEvaluationSource;
    remarks: string | null;
    gradedBy: string | null;
    gradedAt: string | null;
  }>;
}

export interface UpdateQuestionGradeInput {
  evaluationId: string;
  questionId: string;
  awardedMarks: number;
  remarks: string | null;
  source: QuestionEvaluationSource;
  requiresManualReview: boolean;
  gradedBy: string;
  gradedAt: string;
  recomputeTotals: (
    items: QuestionEvaluationRecord[],
    passingMarks: number,
    maxTotalMarks: number,
  ) => {
    autoScore: number;
    manualScore: number;
    totalScore: number;
    status: EvaluationStatus;
  };
}

export interface FinalizeEvaluationInput {
  evaluationId: string;
  finalizedBy: string;
  finalizedAt: string;
  overallFeedback: string | null;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  passed: boolean;
}

export interface EvaluationRepositoryPort {
  findById(id: string): Promise<EvaluationRecord | null>;
  findByAttemptId(attemptId: string): Promise<EvaluationRecord | null>;
  findByAttemptIds(attemptIds: string[]): Promise<EvaluationRecord[]>;
  createWithQuestions(input: CreateEvaluationInput): Promise<EvaluationRecord>;
  replaceUnfinalizedAutoScores(
    evaluationId: string,
    evaluatorId: string,
    autoScore: number,
    manualScore: number,
    totalScore: number,
    status: EvaluationStatus,
    questions: CreateEvaluationInput['questionEvaluations'],
  ): Promise<EvaluationRecord>;
  updateQuestionGradeTransactionally(input: UpdateQuestionGradeInput): Promise<EvaluationRecord>;
  updateOverallFeedback(
    evaluationId: string,
    evaluatorId: string,
    overallFeedback: string | null,
  ): Promise<EvaluationRecord>;
  finalizeTransactionally(input: FinalizeEvaluationInput): Promise<EvaluationRecord>;
}

export const AUTH_TOKEN_VERIFIER = Symbol('AUTH_TOKEN_VERIFIER');
export const QUESTION_BANK_PORT = Symbol('QUESTION_BANK_PORT');
export const ASSESSMENT_PORT = Symbol('ASSESSMENT_PORT');
export const EXAMINATION_PORT = Symbol('EXAMINATION_PORT');
export const EVALUATION_REPOSITORY = Symbol('EVALUATION_REPOSITORY');
export const PRISMA_CLIENT_PORT = Symbol('PRISMA_CLIENT_PORT');

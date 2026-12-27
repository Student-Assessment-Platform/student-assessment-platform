/**
 * Authoritative Evaluation & Grading contracts owned by Team H.
 *
 * Published in `@sap/types` for downstream integration with Team I
 * (Results & Analytics) and UI/API alignment across Team H.
 *
 * IMPORTANT:
 * - Do not expose faculty answer-key evaluation DTOs to `STUDENT` clients.
 * - Finalized `Evaluation` records are the single source of truth for scores.
 */

export const EVALUATION_STATUSES = [
  'PENDING',
  'IN_PROGRESS',
  'READY_TO_FINALIZE',
  'FINALIZED',
] as const;

export type EvaluationStatus = (typeof EVALUATION_STATUSES)[number];

export const QUESTION_EVALUATION_SOURCES = ['AUTO', 'MANUAL', 'HYBRID'] as const;

export type QuestionEvaluationSource = (typeof QUESTION_EVALUATION_SOURCES)[number];

export const SUPPORTED_QUESTION_TYPES = [
  'SINGLE_CHOICE',
  'MULTI_SELECT',
  'TRUE_FALSE',
  'SHORT_ANSWER',
  'LONG_ANSWER',
] as const;

export type EvaluationQuestionType = (typeof SUPPORTED_QUESTION_TYPES)[number];

export interface QuestionEvaluationRecord {
  id: string;
  evaluationId: string;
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
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationRecord {
  id: string;
  attemptId: string;
  assessmentId: string;
  studentId: string;
  evaluatorId: string | null;
  status: EvaluationStatus;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxTotalMarks: number;
  passingMarks: number;
  passed: boolean | null;
  overallFeedback: string | null;
  finalizedAt: string | null;
  finalizedBy: string | null;
  createdAt: string;
  updatedAt: string;
  questionEvaluations: QuestionEvaluationRecord[];
}

/**
 * Authoritative finalized evaluation DTO consumed by Team I (Results & Analytics).
 * Never populated for unfinalized evaluations.
 */
export interface FinalizedEvaluationDto {
  evaluationId: string;
  attemptId: string;
  assessmentId: string;
  studentId: string;
  status: 'FINALIZED';
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxTotalMarks: number;
  passingMarks: number;
  passed: boolean;
  overallFeedback: string | null;
  finalizedAt: string;
  finalizedBy: string;
  questionScores: Array<{
    questionId: string;
    maxMarks: number;
    awardedMarks: number;
    isCorrect: boolean | null;
    source: QuestionEvaluationSource;
    remarks: string | null;
  }>;
}

/**
 * Faculty/Admin-only evaluation review item including answer-key references.
 * NEVER serialize or return this DTO to STUDENT roles.
 */
export interface QuestionReviewItem {
  questionEvaluationId: string;
  questionId: string;
  studentAnswerId: string | null;
  orderIndex: number;
  prompt: string;
  questionType: EvaluationQuestionType;
  maxMarks: number;
  options: Array<{
    id: string;
    text: string;
    isCorrect: boolean;
  }>;
  referenceAnswer: string | null;
  studentSelectedOptionIds: string[];
  studentTextAnswer: string | null;
  awardedMarks: number | null;
  isCorrect: boolean | null;
  requiresManualReview: boolean;
  source: QuestionEvaluationSource;
  remarks: string | null;
  gradedBy: string | null;
  gradedAt: string | null;
}

export interface EvaluationReviewDto {
  id: string;
  attemptId: string;
  assessmentId: string;
  assessmentTitle: string;
  studentId: string;
  studentDisplayName: string;
  studentIdentifier: string;
  submittedAt: string;
  evaluatorId: string | null;
  status: EvaluationStatus;
  autoScore: number;
  manualScore: number;
  totalScore: number;
  maxTotalMarks: number;
  passingMarks: number;
  passed: boolean | null;
  pendingManualCount: number;
  overallFeedback: string | null;
  finalizedAt: string | null;
  finalizedBy: string | null;
  updatedAt: string;
  questions: QuestionReviewItem[];
}

export interface SubmissionQueueItemDto {
  evaluationId: string | null;
  attemptId: string;
  assessmentId: string;
  assessmentTitle: string;
  studentId: string;
  studentDisplayName: string;
  studentIdentifier: string;
  submittedAt: string;
  status: EvaluationStatus;
  totalScore: number | null;
  maxTotalMarks: number;
  pendingManualCount: number;
  totalQuestions: number;
  updatedAt: string | null;
}

export interface EvaluationDashboardSummaryDto {
  totalSubmissions: number;
  pendingCount: number;
  inProgressCount: number;
  readyToFinalizeCount: number;
  finalizedCount: number;
  averageFinalizedPercentage: number | null;
  assessments: Array<{
    assessmentId: string;
    assessmentTitle: string;
    totalSubmissions: number;
    pendingCount: number;
    inProgressCount: number;
    readyToFinalizeCount: number;
    finalizedCount: number;
  }>;
}

export interface EvaluationApiErrorDto {
  statusCode: number;
  error: string;
  message: string;
  details: unknown[];
  timestamp: string;
  path: string;
}

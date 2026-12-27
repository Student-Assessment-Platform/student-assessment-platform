export {
  EVALUATION_STATUSES,
  QUESTION_EVALUATION_SOURCES,
  SUPPORTED_QUESTION_TYPES,
} from '@sap/types';

export type {
  EvaluationApiErrorDto,
  EvaluationDashboardSummaryDto,
  EvaluationQuestionType,
  EvaluationRecord,
  EvaluationReviewDto,
  EvaluationStatus,
  FinalizedEvaluationDto,
  QuestionEvaluationRecord,
  QuestionEvaluationSource,
  QuestionReviewItem,
  SubmissionQueueItemDto,
} from '@sap/types';

export interface SubmissionQueueFilters {
  status?: 'PENDING' | 'IN_PROGRESS' | 'READY_TO_FINALIZE' | 'FINALIZED' | '';
  assessmentId?: string;
  search?: string;
}

export interface ManualGradePayload {
  awardedMarks: number;
  remarks: string | null;
}

export interface OverallFeedbackPayload {
  overallFeedback: string | null;
}

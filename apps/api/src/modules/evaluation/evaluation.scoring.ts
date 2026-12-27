import type {
  EvaluationQuestionType,
  EvaluationStatus,
  QuestionEvaluationRecord,
  QuestionEvaluationSource,
} from '@sap/types';
import type { FacultyQuestionContract, SubmittedAnswerContract } from './evaluation.types.js';

export interface ObjectiveGradeResult {
  awardedMarks: number | null;
  isCorrect: boolean | null;
  requiresManualReview: boolean;
  source: QuestionEvaluationSource;
}

export interface EvaluationTotals {
  autoScore: number;
  manualScore: number;
  totalScore: number;
  pendingManualCount: number;
  readyToFinalize: boolean;
  passed: boolean;
  status: EvaluationStatus;
}

/**
 * Rounds numeric scores to 2 decimal places to prevent IEEE 754 drift.
 */
export function roundScore(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isObjectiveQuestionType(type: EvaluationQuestionType): boolean {
  return type === 'SINGLE_CHOICE' || type === 'MULTI_SELECT' || type === 'TRUE_FALSE';
}

/**
 * Enforces strict server-side marks validation:
 * - must be a finite number
 * - 0 <= awardedMarks <= maxMarks
 * - at most 2 decimal places
 */
export function validateAwardedMarks(
  awardedMarks: number,
  maxMarks: number,
): { ok: true; value: number } | { ok: false; reason: string } {
  if (typeof maxMarks !== 'number' || !Number.isFinite(maxMarks) || maxMarks < 0) {
    return { ok: false, reason: 'Question maxMarks must be a finite non-negative number.' };
  }
  if (typeof awardedMarks !== 'number' || !Number.isFinite(awardedMarks)) {
    return { ok: false, reason: 'Awarded marks must be a finite number.' };
  }
  if (awardedMarks < 0) {
    return { ok: false, reason: 'Awarded marks cannot be negative.' };
  }
  if (awardedMarks > maxMarks) {
    return { ok: false, reason: `Awarded marks cannot exceed max marks (${maxMarks}).` };
  }
  const rounded = roundScore(awardedMarks);
  if (Math.abs(awardedMarks - rounded) > 1e-9) {
    return { ok: false, reason: 'Awarded marks may have at most 2 decimal places.' };
  }
  return { ok: true, value: rounded };
}

/**
 * Deterministic server-side objective question evaluator.
 * - SINGLE_CHOICE & TRUE_FALSE: exact single correct option ID match.
 * - MULTI_SELECT: exact set match (order-independent, duplicate-safe).
 * - Unanswered objective question: 0 marks, isCorrect = false.
 * - Subjective questions (SHORT_ANSWER / LONG_ANSWER): deferred to manual grading.
 */
export function gradeObjectiveQuestion(
  question: FacultyQuestionContract,
  maxMarks: number,
  answer: SubmittedAnswerContract | undefined,
): ObjectiveGradeResult {
  if (!isObjectiveQuestionType(question.questionType)) {
    return {
      awardedMarks: null,
      isCorrect: null,
      requiresManualReview: true,
      source: 'MANUAL',
    };
  }

  const correctOptionIds = new Set(
    question.options.filter((opt) => opt.isCorrect).map((o) => o.id),
  );
  const selectedIds = new Set((answer?.selectedOptionIds ?? []).filter((id) => id.length > 0));

  if (selectedIds.size === 0) {
    return {
      awardedMarks: 0,
      isCorrect: false,
      requiresManualReview: false,
      source: 'AUTO',
    };
  }

  // Guard against misconfigured objective questions without an answer key.
  if (correctOptionIds.size === 0) {
    return {
      awardedMarks: null,
      isCorrect: null,
      requiresManualReview: true,
      source: 'MANUAL',
    };
  }

  let isCorrect = false;
  if (question.questionType === 'SINGLE_CHOICE' || question.questionType === 'TRUE_FALSE') {
    if (selectedIds.size === 1 && correctOptionIds.size === 1) {
      const [selected] = Array.from(selectedIds);
      isCorrect = selected !== undefined && correctOptionIds.has(selected);
    }
  } else {
    isCorrect =
      selectedIds.size === correctOptionIds.size &&
      Array.from(selectedIds).every((id) => correctOptionIds.has(id));
  }

  return {
    awardedMarks: isCorrect ? roundScore(maxMarks) : 0,
    isCorrect,
    requiresManualReview: false,
    source: 'AUTO',
  };
}

/**
 * Recomputes authoritative server-side totals from persisted question-level scores.
 * Client-supplied totals are never accepted.
 */
export function computeEvaluationTotals(
  questionEvaluations: ReadonlyArray<
    Pick<QuestionEvaluationRecord, 'awardedMarks' | 'maxMarks' | 'source' | 'requiresManualReview'>
  >,
  passingMarks: number,
  maxTotalMarks: number,
): EvaluationTotals {
  let autoScore = 0;
  let manualScore = 0;
  let pendingManualCount = 0;

  for (const item of questionEvaluations) {
    if (item.awardedMarks === null) {
      pendingManualCount += 1;
      continue;
    }
    if (item.source === 'AUTO') {
      autoScore += item.awardedMarks;
    } else {
      manualScore += item.awardedMarks;
    }
  }

  const roundedAuto = roundScore(autoScore);
  const roundedManual = roundScore(manualScore);
  const totalScore = roundScore(Math.min(roundedAuto + roundedManual, maxTotalMarks));
  const readyToFinalize = questionEvaluations.length > 0 && pendingManualCount === 0;
  const passed = totalScore >= roundScore(passingMarks);

  let status: EvaluationStatus = 'IN_PROGRESS';
  if (readyToFinalize) {
    status = 'READY_TO_FINALIZE';
  } else if (roundedAuto === 0 && roundedManual === 0 && pendingManualCount > 0) {
    status = 'PENDING';
  }

  return {
    autoScore: roundedAuto,
    manualScore: roundedManual,
    totalScore,
    pendingManualCount,
    readyToFinalize,
    passed,
    status,
  };
}

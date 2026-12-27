import type {
  EvaluationDashboardSummaryDto,
  EvaluationReviewDto,
  EvaluationStatus,
  FinalizedEvaluationDto,
  ManualGradePayload,
  OverallFeedbackPayload,
  QuestionReviewItem,
  SubmissionQueueFilters,
  SubmissionQueueItemDto,
} from '../types';

export function roundScore(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isObjectiveQuestionType(type: QuestionReviewItem['questionType']): boolean {
  return type === 'SINGLE_CHOICE' || type === 'MULTI_SELECT' || type === 'TRUE_FALSE';
}

export function recomputeEvaluation(record: EvaluationReviewDto): EvaluationReviewDto {
  let autoScore = 0;
  let manualScore = 0;
  let pendingManualCount = 0;

  for (const q of record.questions) {
    if (q.awardedMarks === null) {
      pendingManualCount += 1;
      continue;
    }
    if (q.source === 'AUTO') {
      autoScore += q.awardedMarks;
    } else {
      manualScore += q.awardedMarks;
    }
  }

  const roundedAuto = roundScore(autoScore);
  const roundedManual = roundScore(manualScore);
  const totalScore = roundScore(Math.min(roundedAuto + roundedManual, record.maxTotalMarks));

  let status: EvaluationStatus = record.status;
  if (record.status !== 'FINALIZED') {
    if (pendingManualCount === 0) {
      status = 'READY_TO_FINALIZE';
    } else if (roundedAuto === 0 && roundedManual === 0) {
      status = 'PENDING';
    } else {
      status = 'IN_PROGRESS';
    }
  }

  return {
    ...record,
    autoScore: roundedAuto,
    manualScore: roundedManual,
    totalScore,
    pendingManualCount,
    status,
  };
}

export function computeDashboardSummary(
  evaluations: readonly EvaluationReviewDto[],
): EvaluationDashboardSummaryDto {
  let pendingCount = 0;
  let inProgressCount = 0;
  let readyToFinalizeCount = 0;
  let finalizedCount = 0;
  let finalizedPctSum = 0;
  let finalizedPctCount = 0;

  const byAssessment = new Map<string, EvaluationDashboardSummaryDto['assessments'][number]>();

  for (const e of evaluations) {
    const bucket = byAssessment.get(e.assessmentId) ?? {
      assessmentId: e.assessmentId,
      assessmentTitle: e.assessmentTitle,
      totalSubmissions: 0,
      pendingCount: 0,
      inProgressCount: 0,
      readyToFinalizeCount: 0,
      finalizedCount: 0,
    };
    bucket.totalSubmissions += 1;

    if (e.status === 'PENDING') {
      pendingCount += 1;
      bucket.pendingCount += 1;
    } else if (e.status === 'IN_PROGRESS') {
      inProgressCount += 1;
      bucket.inProgressCount += 1;
    } else if (e.status === 'READY_TO_FINALIZE') {
      readyToFinalizeCount += 1;
      bucket.readyToFinalizeCount += 1;
    } else {
      finalizedCount += 1;
      bucket.finalizedCount += 1;
      if (e.maxTotalMarks > 0) {
        finalizedPctSum += (e.totalScore / e.maxTotalMarks) * 100;
        finalizedPctCount += 1;
      }
    }
    byAssessment.set(e.assessmentId, bucket);
  }

  return {
    totalSubmissions: evaluations.length,
    pendingCount,
    inProgressCount,
    readyToFinalizeCount,
    finalizedCount,
    averageFinalizedPercentage:
      finalizedPctCount > 0 ? roundScore(finalizedPctSum / finalizedPctCount) : null,
    assessments: Array.from(byAssessment.values()),
  };
}

export function filterSubmissionQueue(
  evaluations: readonly EvaluationReviewDto[],
  filters: SubmissionQueueFilters = {},
): SubmissionQueueItemDto[] {
  const searchLower = filters.search?.trim().toLowerCase() ?? '';
  return evaluations
    .filter((e) => {
      if (filters.status && e.status !== filters.status) return false;
      if (filters.assessmentId && e.assessmentId !== filters.assessmentId) return false;
      if (searchLower.length > 0) {
        const haystack =
          `${e.studentDisplayName} ${e.studentIdentifier} ${e.assessmentTitle} ${e.attemptId}`.toLowerCase();
        if (!haystack.includes(searchLower)) return false;
      }
      return true;
    })
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((e) => ({
      evaluationId: e.id,
      attemptId: e.attemptId,
      assessmentId: e.assessmentId,
      assessmentTitle: e.assessmentTitle,
      studentId: e.studentId,
      studentDisplayName: e.studentDisplayName,
      studentIdentifier: e.studentIdentifier,
      submittedAt: e.submittedAt,
      status: e.status,
      totalScore: e.status === 'PENDING' ? null : e.totalScore,
      maxTotalMarks: e.maxTotalMarks,
      pendingManualCount: e.pendingManualCount,
      totalQuestions: e.questions.length,
      updatedAt: e.updatedAt,
    }));
}

export function applyAutoEvaluation(
  current: EvaluationReviewDto,
  evaluatorId: string,
  now: string,
): EvaluationReviewDto {
  const updatedQuestions = current.questions.map((q) => {
    if (!isObjectiveQuestionType(q.questionType)) {
      if (q.awardedMarks !== null) return q;
      return { ...q, requiresManualReview: true, source: 'MANUAL' as const };
    }
    // Preserve deliberate manual/hybrid overrides during re-evaluation.
    if (q.source === 'HYBRID' && q.awardedMarks !== null) {
      return q;
    }

    const correctIds = new Set(q.options.filter((o) => o.isCorrect).map((o) => o.id));
    const selectedIds = new Set(q.studentSelectedOptionIds.filter((id) => id.length > 0));

    if (selectedIds.size === 0) {
      return {
        ...q,
        awardedMarks: 0,
        isCorrect: false,
        requiresManualReview: false,
        source: 'AUTO' as const,
        gradedBy: evaluatorId,
        gradedAt: now,
      };
    }

    const isCorrect =
      correctIds.size > 0 &&
      selectedIds.size === correctIds.size &&
      Array.from(selectedIds).every((id) => correctIds.has(id));

    return {
      ...q,
      awardedMarks: isCorrect ? q.maxMarks : 0,
      isCorrect,
      requiresManualReview: false,
      source: 'AUTO' as const,
      gradedBy: evaluatorId,
      gradedAt: now,
    };
  });

  return recomputeEvaluation({
    ...current,
    evaluatorId,
    updatedAt: now,
    questions: updatedQuestions,
  });
}

export function applyManualGrade(
  current: EvaluationReviewDto,
  questionId: string,
  payload: ManualGradePayload,
  evaluatorId: string,
  now: string,
): EvaluationReviewDto {
  const target = current.questions.find((q) => q.questionId === questionId);
  if (!target) {
    throw new Error('Question not found.');
  }

  const isObjective = isObjectiveQuestionType(target.questionType);
  const updatedQuestions = current.questions.map((q) =>
    q.questionId === questionId
      ? {
          ...q,
          awardedMarks: roundScore(payload.awardedMarks),
          remarks: payload.remarks,
          source: isObjective ? ('HYBRID' as const) : ('MANUAL' as const),
          requiresManualReview: false,
          gradedBy: evaluatorId,
          gradedAt: now,
        }
      : q,
  );

  return recomputeEvaluation({
    ...current,
    evaluatorId,
    updatedAt: now,
    questions: updatedQuestions,
  });
}

export function applyOverallFeedback(
  current: EvaluationReviewDto,
  payload: OverallFeedbackPayload,
  now: string,
): EvaluationReviewDto {
  return {
    ...current,
    overallFeedback: payload.overallFeedback,
    updatedAt: now,
  };
}

export function buildFinalizedEvaluation(
  current: EvaluationReviewDto,
  evaluatorId: string,
  now: string,
  overallFeedback?: string | null,
): { updated: EvaluationReviewDto; dto: FinalizedEvaluationDto } {
  const recomputed = recomputeEvaluation(current);
  const passed = recomputed.totalScore >= recomputed.passingMarks;
  const finalizedFeedback =
    overallFeedback === undefined ? recomputed.overallFeedback : overallFeedback;

  const updated: EvaluationReviewDto = {
    ...recomputed,
    status: 'FINALIZED',
    passed,
    overallFeedback: finalizedFeedback,
    finalizedAt: now,
    finalizedBy: evaluatorId,
    updatedAt: now,
  };

  const dto: FinalizedEvaluationDto = {
    evaluationId: updated.id,
    attemptId: updated.attemptId,
    assessmentId: updated.assessmentId,
    studentId: updated.studentId,
    status: 'FINALIZED',
    autoScore: updated.autoScore,
    manualScore: updated.manualScore,
    totalScore: updated.totalScore,
    maxTotalMarks: updated.maxTotalMarks,
    passingMarks: updated.passingMarks,
    passed,
    overallFeedback: updated.overallFeedback,
    finalizedAt: now,
    finalizedBy: evaluatorId,
    questionScores: updated.questions.map((q) => ({
      questionId: q.questionId,
      maxMarks: q.maxMarks,
      awardedMarks: q.awardedMarks ?? 0,
      isCorrect: q.isCorrect,
      source: q.source,
      remarks: q.remarks,
    })),
  };

  return { updated, dto };
}

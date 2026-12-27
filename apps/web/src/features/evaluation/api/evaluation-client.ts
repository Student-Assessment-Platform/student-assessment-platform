import type {
  EvaluationApiErrorDto,
  EvaluationDashboardSummaryDto,
  EvaluationReviewDto,
  EvaluationStatus,
  FinalizedEvaluationDto,
  ManualGradePayload,
  OverallFeedbackPayload,
  SubmissionQueueFilters,
  SubmissionQueueItemDto,
} from '../types';
import { createInitialMockEvaluations } from './mock-data';

const API_BASE_URL =
  typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_BASE_URL
    ? process.env.NEXT_PUBLIC_API_BASE_URL
    : 'http://localhost:4000/api/v1';

/**
 * Uses the mock preview adapter when explicitly enabled OR in local standalone dev
 * while backend auth (Team B) and upstream modules (Teams D/E/G) are pending.
 * Set `NEXT_PUBLIC_EVALUATION_MOCK_MODE=false` to force live API calls.
 */
export function isEvaluationMockMode(): boolean {
  if (typeof process === 'undefined') return true;
  return process.env.NEXT_PUBLIC_EVALUATION_MOCK_MODE !== 'false';
}

export class EvaluationApiError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'EvaluationApiError';
    this.statusCode = statusCode;
  }
}

function roundScore(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function recomputeMockEvaluation(record: EvaluationReviewDto): EvaluationReviewDto {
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

/**
 * In-memory mock client mirroring exact Team H backend rules for preview/testing.
 * Note: Authoritative scoring, RBAC, and finalization always execute server-side
 * in production (`apps/api/src/modules/evaluation`).
 */
export function createMockEvaluationClient() {
  let evaluations: EvaluationReviewDto[] = createInitialMockEvaluations();

  const findOrThrow = (id: string): EvaluationReviewDto => {
    const found = evaluations.find((e) => e.id === id);
    if (!found) throw new EvaluationApiError('Evaluation not found.', 404);
    return found;
  };

  return {
    async getDashboard(): Promise<EvaluationDashboardSummaryDto> {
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
    },

    async listSubmissions(filters: SubmissionQueueFilters = {}): Promise<SubmissionQueueItemDto[]> {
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
    },

    async getEvaluation(id: string): Promise<EvaluationReviewDto> {
      return structuredClone(findOrThrow(id));
    },

    async autoEvaluateAttempt(attemptId: string): Promise<EvaluationReviewDto> {
      const idx = evaluations.findIndex((e) => e.attemptId === attemptId);
      if (idx === -1) throw new EvaluationApiError('Attempt not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Finalized evaluations cannot be re-evaluated.', 409);
      }

      const now = new Date().toISOString();
      const updatedQuestions = current.questions.map((q) => {
        if (q.questionType === 'SHORT_ANSWER' || q.questionType === 'LONG_ANSWER') {
          if (q.awardedMarks !== null) return q;
          return { ...q, requiresManualReview: true, source: 'MANUAL' as const };
        }
        const correctIds = new Set(q.options.filter((o) => o.isCorrect).map((o) => o.id));
        const selectedIds = new Set(q.studentSelectedOptionIds);
        const isCorrect =
          selectedIds.size > 0 &&
          selectedIds.size === correctIds.size &&
          Array.from(selectedIds).every((id) => correctIds.has(id));
        return {
          ...q,
          awardedMarks: isCorrect ? q.maxMarks : 0,
          isCorrect,
          requiresManualReview: false,
          source: 'AUTO' as const,
          gradedBy: 'teacher-1',
          gradedAt: now,
        };
      });

      const next = recomputeMockEvaluation({
        ...current,
        evaluatorId: 'teacher-1',
        updatedAt: now,
        questions: updatedQuestions,
      });
      evaluations = evaluations.map((e, i) => (i === idx ? next : e));
      return structuredClone(next);
    },

    async saveManualGrade(
      evaluationId: string,
      questionId: string,
      payload: ManualGradePayload,
    ): Promise<EvaluationReviewDto> {
      const idx = evaluations.findIndex((e) => e.id === evaluationId);
      if (idx === -1) throw new EvaluationApiError('Evaluation not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Finalized evaluations cannot be modified.', 409);
      }

      const target = current.questions.find((q) => q.questionId === questionId);
      if (!target) throw new EvaluationApiError('Question not found.', 404);
      if (!Number.isFinite(payload.awardedMarks) || payload.awardedMarks < 0) {
        throw new EvaluationApiError('Awarded marks cannot be negative.', 400);
      }
      if (payload.awardedMarks > target.maxMarks) {
        throw new EvaluationApiError(`Awarded marks cannot exceed ${target.maxMarks}.`, 400);
      }

      const now = new Date().toISOString();
      const isObjective =
        target.questionType === 'SINGLE_CHOICE' ||
        target.questionType === 'MULTI_SELECT' ||
        target.questionType === 'TRUE_FALSE';

      const updatedQuestions = current.questions.map((q) =>
        q.questionId === questionId
          ? {
              ...q,
              awardedMarks: roundScore(payload.awardedMarks),
              remarks: payload.remarks,
              source: isObjective ? ('HYBRID' as const) : ('MANUAL' as const),
              requiresManualReview: false,
              gradedBy: 'teacher-1',
              gradedAt: now,
            }
          : q,
      );

      const next = recomputeMockEvaluation({
        ...current,
        evaluatorId: 'teacher-1',
        updatedAt: now,
        questions: updatedQuestions,
      });
      evaluations = evaluations.map((e, i) => (i === idx ? next : e));
      return structuredClone(next);
    },

    async saveOverallFeedback(
      evaluationId: string,
      payload: OverallFeedbackPayload,
    ): Promise<EvaluationReviewDto> {
      const idx = evaluations.findIndex((e) => e.id === evaluationId);
      if (idx === -1) throw new EvaluationApiError('Evaluation not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Finalized evaluations cannot be modified.', 409);
      }

      const next: EvaluationReviewDto = {
        ...current,
        overallFeedback: payload.overallFeedback,
        updatedAt: new Date().toISOString(),
      };
      evaluations = evaluations.map((e, i) => (i === idx ? next : e));
      return structuredClone(next);
    },

    async finalizeEvaluation(
      evaluationId: string,
      overallFeedback?: string | null,
    ): Promise<FinalizedEvaluationDto> {
      const idx = evaluations.findIndex((e) => e.id === evaluationId);
      if (idx === -1) throw new EvaluationApiError('Evaluation not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Evaluation is already finalized.', 409);
      }

      const recomputed = recomputeMockEvaluation(current);
      if (recomputed.pendingManualCount > 0) {
        throw new EvaluationApiError(
          `Cannot finalize: ${recomputed.pendingManualCount} question(s) still require grading.`,
          409,
        );
      }

      const now = new Date().toISOString();
      const passed = recomputed.totalScore >= recomputed.passingMarks;
      const finalizedFeedback =
        overallFeedback === undefined ? recomputed.overallFeedback : overallFeedback;

      const finalized: EvaluationReviewDto = {
        ...recomputed,
        status: 'FINALIZED',
        passed,
        overallFeedback: finalizedFeedback,
        finalizedAt: now,
        finalizedBy: 'teacher-1',
        updatedAt: now,
      };
      evaluations = evaluations.map((e, i) => (i === idx ? finalized : e));

      return {
        evaluationId: finalized.id,
        attemptId: finalized.attemptId,
        assessmentId: finalized.assessmentId,
        studentId: finalized.studentId,
        status: 'FINALIZED',
        autoScore: finalized.autoScore,
        manualScore: finalized.manualScore,
        totalScore: finalized.totalScore,
        maxTotalMarks: finalized.maxTotalMarks,
        passingMarks: finalized.passingMarks,
        passed,
        overallFeedback: finalized.overallFeedback,
        finalizedAt: now,
        finalizedBy: 'teacher-1',
        questionScores: finalized.questions.map((q) => ({
          questionId: q.questionId,
          maxMarks: q.maxMarks,
          awardedMarks: q.awardedMarks ?? 0,
          isCorrect: q.isCorrect,
          source: q.source,
          remarks: q.remarks,
        })),
      };
    },
  };
}

const mockClientSingleton = createMockEvaluationClient();

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  // Uses HttpOnly cookie session pattern (no tokens in localStorage/sessionStorage).
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errorBody = (await response.json()) as Partial<EvaluationApiErrorDto>;
      if (typeof errorBody.message === 'string') {
        message = errorBody.message;
      }
    } catch {
      // Keep fallback message without leaking raw server responses.
    }
    throw new EvaluationApiError(message, response.status);
  }

  return (await response.json()) as T;
}

export const evaluationClient = {
  async getDashboard(): Promise<EvaluationDashboardSummaryDto> {
    if (isEvaluationMockMode()) return mockClientSingleton.getDashboard();
    return fetchJson<EvaluationDashboardSummaryDto>('/evaluations/dashboard');
  },

  async listSubmissions(filters: SubmissionQueueFilters = {}): Promise<SubmissionQueueItemDto[]> {
    if (isEvaluationMockMode()) return mockClientSingleton.listSubmissions(filters);
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.assessmentId) params.set('assessmentId', filters.assessmentId);
    if (filters.search?.trim()) params.set('search', filters.search.trim());
    const query = params.toString();
    return fetchJson<SubmissionQueueItemDto[]>(
      `/evaluations/submissions${query ? `?${query}` : ''}`,
    );
  },

  async getEvaluation(id: string): Promise<EvaluationReviewDto> {
    if (isEvaluationMockMode()) return mockClientSingleton.getEvaluation(id);
    return fetchJson<EvaluationReviewDto>(`/evaluations/${encodeURIComponent(id)}`);
  },

  async autoEvaluateAttempt(attemptId: string): Promise<EvaluationReviewDto> {
    if (isEvaluationMockMode()) return mockClientSingleton.autoEvaluateAttempt(attemptId);
    return fetchJson<EvaluationReviewDto>(
      `/evaluations/attempts/${encodeURIComponent(attemptId)}/auto-evaluate`,
      { method: 'POST' },
    );
  },

  async saveManualGrade(
    evaluationId: string,
    questionId: string,
    payload: ManualGradePayload,
  ): Promise<EvaluationReviewDto> {
    if (isEvaluationMockMode()) {
      return mockClientSingleton.saveManualGrade(evaluationId, questionId, payload);
    }
    return fetchJson<EvaluationReviewDto>(
      `/evaluations/${encodeURIComponent(evaluationId)}/questions/${encodeURIComponent(questionId)}/grade`,
      { method: 'PUT', body: JSON.stringify(payload) },
    );
  },

  async saveOverallFeedback(
    evaluationId: string,
    payload: OverallFeedbackPayload,
  ): Promise<EvaluationReviewDto> {
    if (isEvaluationMockMode()) {
      return mockClientSingleton.saveOverallFeedback(evaluationId, payload);
    }
    return fetchJson<EvaluationReviewDto>(
      `/evaluations/${encodeURIComponent(evaluationId)}/feedback`,
      { method: 'PUT', body: JSON.stringify(payload) },
    );
  },

  async finalizeEvaluation(
    evaluationId: string,
    overallFeedback?: string | null,
  ): Promise<FinalizedEvaluationDto> {
    if (isEvaluationMockMode()) {
      return mockClientSingleton.finalizeEvaluation(evaluationId, overallFeedback);
    }
    return fetchJson<FinalizedEvaluationDto>(
      `/evaluations/${encodeURIComponent(evaluationId)}/finalize`,
      {
        method: 'POST',
        body: JSON.stringify(overallFeedback === undefined ? {} : { overallFeedback }),
      },
    );
  },
};

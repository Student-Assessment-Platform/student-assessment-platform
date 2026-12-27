import type {
  EvaluationApiErrorDto,
  EvaluationDashboardSummaryDto,
  EvaluationReviewDto,
  FinalizedEvaluationDto,
  ManualGradePayload,
  OverallFeedbackPayload,
  SubmissionQueueFilters,
  SubmissionQueueItemDto,
} from '../types';
import { createInitialMockEvaluations } from './mock-data';
import {
  applyAutoEvaluation,
  applyManualGrade,
  applyOverallFeedback,
  buildFinalizedEvaluation,
  computeDashboardSummary,
  filterSubmissionQueue,
  recomputeEvaluation,
} from './mock-logic';

const API_BASE_URL =
  typeof process !== 'undefined' && process.env.NEXT_PUBLIC_API_BASE_URL
    ? process.env.NEXT_PUBLIC_API_BASE_URL
    : 'http://localhost:4000/api/v1';

/**
 * Stores ONLY non-sensitive mock evaluation records for the current browser tab
 * session so saved marks, feedback, and finalized locks survive route navigation
 * and page refresh while in mock mode. NEVER stores auth tokens or secrets.
 */
const MOCK_SESSION_STORAGE_KEY = 'sap_team_h_mock_evaluations_v1';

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

function readPersistedMockEvaluations(): EvaluationReviewDto[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(MOCK_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed as EvaluationReviewDto[];
  } catch {
    return null;
  }
}

function writePersistedMockEvaluations(data: EvaluationReviewDto[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(MOCK_SESSION_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota/privacy errors and continue in memory.
  }
}

function clearPersistedMockEvaluations(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(MOCK_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(value - Math.round((value + Number.EPSILON) * 100) / 100) < 1e-9;
}

export function createMockEvaluationClient(options?: {
  persistSession?: boolean;
  latencyMs?: number;
}) {
  const persistSession = options?.persistSession ?? false;
  const latencyMs = options?.latencyMs ?? 0;

  let evaluations: EvaluationReviewDto[] =
    (persistSession ? readPersistedMockEvaluations() : null) ?? createInitialMockEvaluations();

  const wait = () =>
    latencyMs > 0
      ? new Promise<void>((resolve) => setTimeout(resolve, latencyMs))
      : Promise.resolve();

  const syncFromSession = () => {
    if (!persistSession) return;
    const stored = readPersistedMockEvaluations();
    if (stored) evaluations = stored;
  };

  const commit = (next: EvaluationReviewDto[]) => {
    evaluations = next;
    if (persistSession) writePersistedMockEvaluations(evaluations);
  };

  const findOrThrow = (id: string): EvaluationReviewDto => {
    const found = evaluations.find((e) => e.id === id);
    if (!found) throw new EvaluationApiError('Evaluation not found.', 404);
    return found;
  };

  return {
    resetMockSession(): void {
      evaluations = createInitialMockEvaluations();
      if (persistSession) clearPersistedMockEvaluations();
    },

    async getDashboard(): Promise<EvaluationDashboardSummaryDto> {
      await wait();
      syncFromSession();
      return computeDashboardSummary(evaluations);
    },

    async listSubmissions(filters: SubmissionQueueFilters = {}): Promise<SubmissionQueueItemDto[]> {
      await wait();
      syncFromSession();
      return filterSubmissionQueue(evaluations, filters);
    },

    async getEvaluation(id: string): Promise<EvaluationReviewDto> {
      await wait();
      syncFromSession();
      return structuredClone(findOrThrow(id));
    },

    async autoEvaluateAttempt(attemptId: string): Promise<EvaluationReviewDto> {
      await wait();
      syncFromSession();
      const idx = evaluations.findIndex((e) => e.attemptId === attemptId);
      if (idx === -1) throw new EvaluationApiError('Attempt not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Finalized evaluations cannot be re-evaluated.', 409);
      }

      const next = applyAutoEvaluation(current, 'FAC-CS-014', new Date().toISOString());
      commit(evaluations.map((e, i) => (i === idx ? next : e)));
      return structuredClone(next);
    },

    async saveManualGrade(
      evaluationId: string,
      questionId: string,
      payload: ManualGradePayload,
    ): Promise<EvaluationReviewDto> {
      await wait();
      syncFromSession();
      const idx = evaluations.findIndex((e) => e.id === evaluationId);
      if (idx === -1) throw new EvaluationApiError('Evaluation not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Finalized evaluations cannot be modified.', 409);
      }

      const target = current.questions.find((q) => q.questionId === questionId);
      if (!target) throw new EvaluationApiError('Question not found.', 404);
      if (!Number.isFinite(payload.awardedMarks)) {
        throw new EvaluationApiError('Awarded marks must be a finite number.', 400);
      }
      if (payload.awardedMarks < 0) {
        throw new EvaluationApiError('Awarded marks cannot be negative.', 400);
      }
      if (payload.awardedMarks > target.maxMarks) {
        throw new EvaluationApiError(`Awarded marks cannot exceed ${target.maxMarks}.`, 400);
      }
      if (!hasAtMostTwoDecimals(payload.awardedMarks)) {
        throw new EvaluationApiError('Awarded marks may have at most 2 decimal places.', 400);
      }

      const next = applyManualGrade(
        current,
        questionId,
        payload,
        'FAC-CS-014',
        new Date().toISOString(),
      );
      commit(evaluations.map((e, i) => (i === idx ? next : e)));
      return structuredClone(next);
    },

    async saveOverallFeedback(
      evaluationId: string,
      payload: OverallFeedbackPayload,
    ): Promise<EvaluationReviewDto> {
      await wait();
      syncFromSession();
      const idx = evaluations.findIndex((e) => e.id === evaluationId);
      if (idx === -1) throw new EvaluationApiError('Evaluation not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Finalized evaluations cannot be modified.', 409);
      }

      const next = applyOverallFeedback(current, payload, new Date().toISOString());
      commit(evaluations.map((e, i) => (i === idx ? next : e)));
      return structuredClone(next);
    },

    async finalizeEvaluation(
      evaluationId: string,
      overallFeedback?: string | null,
    ): Promise<FinalizedEvaluationDto> {
      await wait();
      syncFromSession();
      const idx = evaluations.findIndex((e) => e.id === evaluationId);
      if (idx === -1) throw new EvaluationApiError('Evaluation not found.', 404);
      const current = evaluations[idx]!;
      if (current.status === 'FINALIZED') {
        throw new EvaluationApiError('Evaluation is already finalized.', 409);
      }

      const recomputed = recomputeEvaluation(current);
      if (recomputed.pendingManualCount > 0) {
        throw new EvaluationApiError(
          `Cannot finalize: ${recomputed.pendingManualCount} question(s) still require grading.`,
          409,
        );
      }

      const { updated, dto } = buildFinalizedEvaluation(
        current,
        'FAC-CS-014',
        new Date().toISOString(),
        overallFeedback,
      );
      commit(evaluations.map((e, i) => (i === idx ? updated : e)));
      return dto;
    },
  };
}

const mockClientSingleton = createMockEvaluationClient({ persistSession: true, latencyMs: 60 });

export function resetEvaluationMockSession(): void {
  mockClientSingleton.resetMockSession();
}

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

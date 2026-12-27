'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { evaluationClient } from '../api/evaluation-client';
import type { ManualGradePayload, OverallFeedbackPayload, SubmissionQueueFilters } from '../types';

export const evaluationQueryKeys = {
  all: ['evaluation'] as const,
  dashboard: () => [...evaluationQueryKeys.all, 'dashboard'] as const,
  submissions: (filters: SubmissionQueueFilters) =>
    [...evaluationQueryKeys.all, 'submissions', filters] as const,
  detail: (id: string) => [...evaluationQueryKeys.all, 'detail', id] as const,
};

export function useEvaluationDashboard() {
  return useQuery({
    queryKey: evaluationQueryKeys.dashboard(),
    queryFn: () => evaluationClient.getDashboard(),
  });
}

export function useSubmissionQueue(filters: SubmissionQueueFilters) {
  return useQuery({
    queryKey: evaluationQueryKeys.submissions(filters),
    queryFn: () => evaluationClient.listSubmissions(filters),
  });
}

export function useEvaluationDetail(id: string) {
  return useQuery({
    queryKey: evaluationQueryKeys.detail(id),
    queryFn: () => evaluationClient.getEvaluation(id),
    enabled: id.length > 0,
  });
}

export function useAutoEvaluateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (attemptId: string) => evaluationClient.autoEvaluateAttempt(attemptId),
    onSuccess: (updated) => {
      queryClient.setQueryData(evaluationQueryKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: evaluationQueryKeys.dashboard() });
      void queryClient.invalidateQueries({ queryKey: [...evaluationQueryKeys.all, 'submissions'] });
    },
  });
}

export function useGradeQuestionMutation(evaluationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ questionId, payload }: { questionId: string; payload: ManualGradePayload }) =>
      evaluationClient.saveManualGrade(evaluationId, questionId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(evaluationQueryKeys.detail(evaluationId), updated);
      void queryClient.invalidateQueries({ queryKey: evaluationQueryKeys.dashboard() });
      void queryClient.invalidateQueries({ queryKey: [...evaluationQueryKeys.all, 'submissions'] });
    },
  });
}

export function useSaveFeedbackMutation(evaluationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: OverallFeedbackPayload) =>
      evaluationClient.saveOverallFeedback(evaluationId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(evaluationQueryKeys.detail(evaluationId), updated);
    },
  });
}

export function useFinalizeEvaluationMutation(evaluationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (overallFeedback?: string | null) =>
      evaluationClient.finalizeEvaluation(evaluationId, overallFeedback),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: evaluationQueryKeys.detail(evaluationId) });
      void queryClient.invalidateQueries({ queryKey: evaluationQueryKeys.dashboard() });
      void queryClient.invalidateQueries({ queryKey: [...evaluationQueryKeys.all, 'submissions'] });
    },
  });
}

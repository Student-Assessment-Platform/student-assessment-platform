'use client';

import { useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { isEvaluationMockMode } from '../api/evaluation-client';
import {
  useAutoEvaluateMutation,
  useEvaluationDashboard,
  useSubmissionQueue,
} from '../hooks/use-evaluation-queries';
import type { SubmissionQueueFilters } from '../types';
import { EvaluationDashboard } from './evaluation-dashboard';
import { SubmissionQueue } from './submission-queue';

export function EvaluationWorkspace() {
  const [filters, setFilters] = useState<SubmissionQueueFilters>({ status: '' });
  const [activeAutoAttemptId, setActiveAutoAttemptId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const dashboardQuery = useEvaluationDashboard();
  const queueQuery = useSubmissionQueue(filters);
  const autoEvalMutation = useAutoEvaluateMutation();

  const mockMode = isEvaluationMockMode();

  const handleAutoEvaluate = async (attemptId: string) => {
    setActionError(null);
    setActiveAutoAttemptId(attemptId);
    try {
      await autoEvalMutation.mutateAsync(attemptId);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Auto-evaluation failed.');
    } finally {
      setActiveAutoAttemptId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Team H · Evaluation &amp; Grading Management
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Evaluation Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Auto-grade objective answers, enter manual marks and feedback, and finalize
            authoritative scores.
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          <span>Authorized Faculty View (Answer Keys Protected)</span>
        </div>
      </header>

      {mockMode && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Mock Adapter Preview Mode:</strong> Showing local
            fixture data because upstream services (Teams B, D, E, G) and live PostgreSQL are not
            yet connected. Set{' '}
            <code className="rounded bg-amber-100 px-1">
              NEXT_PUBLIC_EVALUATION_MOCK_MODE=false
            </code>{' '}
            to target the NestJS{' '}
            <code className="rounded bg-amber-100 px-1">/api/v1/evaluations</code> API.
          </p>
        </div>
      )}

      <EvaluationDashboard summary={dashboardQuery.data} isLoading={dashboardQuery.isLoading} />

      <SubmissionQueue
        items={queueQuery.data}
        assessments={dashboardQuery.data?.assessments ?? []}
        filters={filters}
        isLoading={queueQuery.isLoading}
        errorMessage={
          actionError ?? (queueQuery.error instanceof Error ? queueQuery.error.message : null)
        }
        autoEvaluatingAttemptId={activeAutoAttemptId}
        onFiltersChange={setFilters}
        onAutoEvaluate={(attemptId) => {
          void handleAutoEvaluate(attemptId);
        }}
      />
    </main>
  );
}

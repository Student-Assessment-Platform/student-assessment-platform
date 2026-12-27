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
import { EvaluationShell } from './evaluation-shell';
import { SubmissionQueue } from './submission-queue';

export function EvaluationWorkspace() {
  const [filters, setFilters] = useState<SubmissionQueueFilters>({ status: '' });
  const [activeAutoAttemptId, setActiveAutoAttemptId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dashboardQuery = useEvaluationDashboard();
  const queueQuery = useSubmissionQueue(filters);
  const autoEvalMutation = useAutoEvaluateMutation();

  const mockMode = isEvaluationMockMode();
  const pendingCount = dashboardQuery.data?.pendingCount;

  const handleAutoEvaluate = async (attemptId: string) => {
    setActionError(null);
    setToastMessage(null);
    setActiveAutoAttemptId(attemptId);
    try {
      await autoEvalMutation.mutateAsync(attemptId);
      setToastMessage(
        `Objective auto-evaluation completed for ${attemptId}. Totals recomputed server-side.`,
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Auto-evaluation failed.');
    } finally {
      setActiveAutoAttemptId(null);
    }
  };

  return (
    <EvaluationShell
      breadcrumbLabel="Evaluation Dashboard"
      pendingCount={pendingCount}
      onNotificationClick={() => {
        if (dashboardQuery.data) {
          setToastMessage(
            `${dashboardQuery.data.pendingCount} submission(s) are pending evaluation across ${dashboardQuery.data.assessments.length} active assessment(s).`,
          );
        }
      }}
    >
      {/* Page Heading + Security Indicator */}
      <section className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-bold tracking-wider text-sky-brand-dark uppercase">
            Evaluation &amp; Grading Management
          </span>
          <h1 className="font-display text-2xl font-extrabold text-ink-navy sm:text-3xl">
            Evaluation Dashboard
          </h1>
          <p className="text-sm text-ink-muted">
            Auto-grade objective answers, enter manual marks and feedback, and finalize
            authoritative scores.
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border-soft bg-surface-card px-4 py-2 text-xs font-semibold text-ink-navy shadow-soft-pill">
          <ShieldCheck className="h-4 w-4 text-mint-dark" aria-hidden="true" />
          <span>Authorized Faculty View — Answer Keys Protected</span>
        </div>
      </section>

      {mockMode && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-gold-soft bg-gold-tint px-4 py-3 text-xs text-ink-navy"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            <strong className="font-bold">Mock Adapter Preview Mode:</strong> Showing local fixture
            data until upstream modules (Teams B, D, E, G) and PostgreSQL are connected. Set{' '}
            <code className="rounded bg-white/80 px-1 font-mono">
              NEXT_PUBLIC_EVALUATION_MOCK_MODE=false
            </code>{' '}
            to target the live NestJS{' '}
            <code className="rounded bg-white/80 px-1 font-mono">/api/v1/evaluations</code> API.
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
        toastMessage={toastMessage}
        autoEvaluatingAttemptId={activeAutoAttemptId}
        onFiltersChange={setFilters}
        onAutoEvaluate={(attemptId) => {
          void handleAutoEvaluate(attemptId);
        }}
        onRetry={() => {
          setActionError(null);
          void queueQuery.refetch();
        }}
        onDismissToast={() => setToastMessage(null)}
      />
    </EvaluationShell>
  );
}

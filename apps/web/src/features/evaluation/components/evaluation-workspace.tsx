'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { isEvaluationMockMode, resetEvaluationMockSession } from '../api/evaluation-client';
import {
  evaluationQueryKeys,
  useAutoEvaluateMutation,
  useEvaluationDashboard,
  useSubmissionQueue,
} from '../hooks/use-evaluation-queries';
import type { EvaluationStatus, SubmissionQueueFilters } from '../types';
import { EvaluationDashboard } from './evaluation-dashboard';
import { EvaluationShell } from './evaluation-shell';
import { SubmissionQueue } from './submission-queue';

export function EvaluationWorkspace() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<SubmissionQueueFilters>({ status: '' });
  const [activeAutoAttemptId, setActiveAutoAttemptId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dashboardQuery = useEvaluationDashboard();
  const queueQuery = useSubmissionQueue(filters);
  const allUnfinalizedQuery = useSubmissionQueue({ status: '' });
  const autoEvalMutation = useAutoEvaluateMutation();

  const mockMode = isEvaluationMockMode();
  const pendingCount = dashboardQuery.data?.pendingCount;
  const notificationItems = (allUnfinalizedQuery.data ?? []).filter(
    (item) => item.status !== 'FINALIZED',
  );

  const scrollToQueue = () => {
    const el = document.getElementById('submission-queue');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectStatus = (status: EvaluationStatus | '') => {
    setFilters((prev) => ({ ...prev, status }));
    scrollToQueue();
  };

  const handleSelectAssessment = (assessmentId: string | undefined) => {
    setFilters((prev) => ({ ...prev, assessmentId }));
    scrollToQueue();
  };

  const handleAutoEvaluate = async (attemptId: string) => {
    setActionError(null);
    setToastMessage(null);
    setActiveAutoAttemptId(attemptId);
    try {
      const updated = await autoEvalMutation.mutateAsync(attemptId);
      setToastMessage(
        `Objective auto-evaluation completed for ${attemptId}. Auto score: ${updated.autoScore} / ${updated.maxTotalMarks}. Totals recomputed.`,
      );
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Auto-evaluation failed.');
    } finally {
      setActiveAutoAttemptId(null);
    }
  };

  const handleResetDemo = () => {
    resetEvaluationMockSession();
    setFilters({ status: '', assessmentId: undefined, search: '' });
    setActionError(null);
    setToastMessage('Mock evaluation session reset to initial sample records.');
    void queryClient.invalidateQueries({ queryKey: evaluationQueryKeys.all });
  };

  return (
    <EvaluationShell
      breadcrumbLabel="Evaluation Dashboard"
      pendingCount={pendingCount}
      notificationItems={notificationItems}
      onUnavailableNavClick={(label, ownerTeam) => {
        setToastMessage(
          `${label} is owned by ${ownerTeam} and is not integrated into this branch yet.`,
        );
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
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-gold-soft bg-gold-tint px-4 py-3 text-xs text-ink-navy"
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <p>
              <strong className="font-bold">Mock Adapter Preview Mode:</strong> Changes persist in
              this browser tab session until upstream modules (Teams B, D, E, G) and PostgreSQL are
              connected. Set{' '}
              <code className="rounded bg-white/80 px-1 font-mono">
                NEXT_PUBLIC_EVALUATION_MOCK_MODE=false
              </code>{' '}
              to target the live NestJS{' '}
              <code className="rounded bg-white/80 px-1 font-mono">/api/v1/evaluations</code> API.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="shrink-0 rounded-full border border-border-soft bg-surface-card px-3 py-1 text-xs font-bold text-ink-navy hover:border-sky-brand"
          >
            Reset demo data
          </button>
        </div>
      )}

      <EvaluationDashboard
        summary={dashboardQuery.data}
        isLoading={dashboardQuery.isLoading}
        activeStatus={filters.status ?? ''}
        activeAssessmentId={filters.assessmentId}
        onSelectStatus={handleSelectStatus}
        onSelectAssessment={handleSelectAssessment}
      />

      <SubmissionQueue
        items={queueQuery.data}
        totalCount={dashboardQuery.data?.totalSubmissions}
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

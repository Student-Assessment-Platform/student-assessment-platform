'use client';

import Link from 'next/link';
import { AlertCircle, ChevronDown, Play, Search, SearchX } from 'lucide-react';
import { formatMarks } from '../schemas';
import {
  EVALUATION_STATUSES,
  type EvaluationDashboardSummaryDto,
  type EvaluationStatus,
  type SubmissionQueueFilters,
  type SubmissionQueueItemDto,
} from '../types';
import { EvaluationStatusBadge } from './status-badge';

const STATUS_TABS: Array<{ value: EvaluationStatus | ''; label: string }> = [
  { value: '', label: 'All' },
  ...EVALUATION_STATUSES.map((status) => ({
    value: status,
    label:
      status === 'PENDING'
        ? 'Pending'
        : status === 'IN_PROGRESS'
          ? 'In Progress'
          : status === 'READY_TO_FINALIZE'
            ? 'Ready'
            : 'Finalized',
  })),
];

export function SubmissionQueue({
  items,
  totalCount,
  assessments,
  filters,
  isLoading,
  errorMessage,
  toastMessage,
  autoEvaluatingAttemptId,
  onFiltersChange,
  onAutoEvaluate,
  onRetry,
  onDismissToast,
}: {
  items: SubmissionQueueItemDto[] | undefined;
  totalCount?: number;
  assessments: EvaluationDashboardSummaryDto['assessments'];
  filters: SubmissionQueueFilters;
  isLoading: boolean;
  errorMessage: string | null;
  toastMessage?: string | null;
  autoEvaluatingAttemptId: string | null;
  onFiltersChange: (next: SubmissionQueueFilters) => void;
  onAutoEvaluate: (attemptId: string) => void;
  onRetry?: () => void;
  onDismissToast?: () => void;
}) {
  const hasActiveFilters = Boolean(
    filters.status || filters.assessmentId || (filters.search && filters.search.trim().length > 0),
  );

  return (
    <section
      id="submission-queue"
      aria-labelledby="queue-heading"
      className="flex flex-col overflow-hidden rounded-3xl border border-border-soft/70 bg-surface-card shadow-soft-card"
    >
      {/* Header + Controls */}
      <div className="flex flex-col gap-4 border-b border-border-soft p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="queue-heading" className="font-display text-lg font-bold text-ink-navy">
              Submission Queue
            </h2>
            <p className="text-xs text-ink-muted sm:text-sm">
              {typeof totalCount === 'number' && items
                ? `Showing ${items.length} of ${totalCount} submissions.`
                : 'Review student submissions and manage evaluation progress.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[270px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                aria-label="Search submissions"
                value={filters.search ?? ''}
                onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
                placeholder="Search student, ID, or attempt..."
                className="h-10 w-full rounded-full border border-border-soft bg-surface-subtle pr-4 pl-10 text-xs text-ink-navy placeholder:text-ink-muted focus:ring-2 focus:ring-sky-brand focus:outline-none sm:text-sm"
              />
            </div>

            <div className="relative">
              <select
                aria-label="Filter by assessment"
                value={filters.assessmentId ?? ''}
                onChange={(event) =>
                  onFiltersChange({ ...filters, assessmentId: event.target.value || undefined })
                }
                className="h-10 appearance-none rounded-full border border-border-soft bg-surface-subtle pr-9 pl-4 text-xs font-medium text-ink-navy focus:ring-2 focus:ring-sky-brand focus:outline-none sm:text-sm"
              >
                <option value="">All Assessments</option>
                {assessments.map((a) => (
                  <option key={a.assessmentId} value={a.assessmentId}>
                    {a.assessmentTitle}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex w-fit flex-wrap gap-0.5 rounded-full border border-border-soft bg-surface-subtle p-1"
            role="tablist"
            aria-label="Submission status filter"
          >
            {STATUS_TABS.map((tab) => {
              const active = (filters.status ?? '') === tab.value;
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onFiltersChange({ ...filters, status: tab.value })}
                  className={`rounded-full px-4 py-1.5 text-xs transition-colors ${
                    active
                      ? 'bg-sky-brand-dark font-bold text-white'
                      : 'font-semibold text-ink-muted hover:text-ink-navy'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => onFiltersChange({ status: '', assessmentId: undefined, search: '' })}
              className="rounded-full border border-border-soft bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink-muted transition-colors hover:border-sky-brand hover:text-ink-navy"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Dismissible Action Toast */}
      {toastMessage && (
        <div
          role="status"
          className="mx-6 mt-4 flex items-center justify-between gap-2 rounded-2xl bg-mint-tint p-3 text-xs font-semibold text-mint-dark"
        >
          <span>{toastMessage}</span>
          {onDismissToast && (
            <button
              type="button"
              onClick={onDismissToast}
              className="font-bold text-mint-dark hover:underline"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="flex flex-col gap-3 p-6 sm:p-8" aria-live="polite">
          <div className="h-12 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-12 animate-pulse rounded-2xl bg-surface-subtle" />
          <div className="h-12 animate-pulse rounded-2xl bg-surface-subtle" />
        </div>
      )}

      {/* Error State */}
      {!isLoading && errorMessage && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-2.5 p-10 text-center"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-coral-tint text-red-700">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-base font-bold text-ink-navy">
            Unable to load submission queue
          </h3>
          <p className="max-w-sm text-xs text-ink-muted">{errorMessage}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-1 rounded-full border border-border-soft bg-surface-subtle px-4 py-2 text-xs font-bold text-ink-navy hover:border-sky-brand"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !errorMessage && items && items.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2.5 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-tint text-sky-brand-dark">
            <SearchX className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-base font-bold text-ink-navy">
            No matching submissions
          </h3>
          <p className="max-w-sm text-xs text-ink-muted">
            Try clearing your search query or switching to a different status tab.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => onFiltersChange({ status: '', assessmentId: undefined, search: '' })}
              className="mt-1 rounded-full border border-border-soft bg-surface-subtle px-4 py-2 text-xs font-bold text-ink-navy hover:border-sky-brand"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Data Table */}
      {!isLoading && !errorMessage && items && items.length > 0 && (
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border-soft bg-surface-subtle/80">
                <th
                  scope="col"
                  className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Student
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Assessment
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Submitted
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Score
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Pending
                </th>
                <th
                  scope="col"
                  className="px-5 py-3.5 text-right text-[11px] font-bold tracking-wider text-ink-muted uppercase"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {items.map((item) => {
                const isRunningAuto = autoEvaluatingAttemptId === item.attemptId;
                const formattedDate = item.submittedAt
                  ? new Date(item.submittedAt).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })
                  : '—';

                return (
                  <tr key={item.attemptId} className="transition-colors hover:bg-surface-subtle/60">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-bold text-ink-navy">{item.studentDisplayName}</p>
                      <p className="font-mono text-xs text-ink-muted">{item.studentIdentifier}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold text-ink-navy">{item.assessmentTitle}</p>
                      <p className="font-mono text-xs text-ink-muted">{item.attemptId}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs whitespace-nowrap text-ink-muted tabular-nums">
                      {formattedDate}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <EvaluationStatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-3.5 text-sm font-bold whitespace-nowrap text-ink-navy tabular-nums">
                      {formatMarks(item.totalScore)} / {formatMarks(item.maxTotalMarks)}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold whitespace-nowrap text-ink-muted tabular-nums">
                      {item.pendingManualCount} / {item.totalQuestions}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {item.status === 'FINALIZED' && item.evaluationId ? (
                        <Link
                          href={`/evaluations/${encodeURIComponent(item.evaluationId)}`}
                          className="inline-flex items-center justify-center rounded-full bg-sky-brand-dark px-4 py-1.5 text-xs font-bold text-white transition-opacity hover:opacity-95"
                        >
                          View
                        </Link>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isRunningAuto}
                            onClick={() => onAutoEvaluate(item.attemptId)}
                            className="inline-flex items-center gap-1 rounded-full border border-border-soft bg-surface-card px-3 py-1.5 text-xs font-semibold text-ink-navy transition-colors hover:bg-surface-subtle disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Play className="h-3.5 w-3.5 text-sky-brand-dark" aria-hidden="true" />
                            <span>{isRunningAuto ? 'Grading...' : 'Auto-Eval'}</span>
                          </button>
                          {item.evaluationId ? (
                            <Link
                              href={`/evaluations/${encodeURIComponent(item.evaluationId)}`}
                              className="inline-flex items-center justify-center rounded-full bg-gold-brand px-4 py-1.5 text-xs font-bold text-ink-navy transition-colors hover:bg-gold-brand-hover"
                            >
                              Review
                            </Link>
                          ) : (
                            <span className="text-xs text-ink-muted">Run Auto-Eval first</span>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

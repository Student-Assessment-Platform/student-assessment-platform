'use client';

import Link from 'next/link';
import { ArrowRight, PlayCircle, Search } from 'lucide-react';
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
  assessments,
  filters,
  isLoading,
  errorMessage,
  autoEvaluatingAttemptId,
  onFiltersChange,
  onAutoEvaluate,
}: {
  items: SubmissionQueueItemDto[] | undefined;
  assessments: EvaluationDashboardSummaryDto['assessments'];
  filters: SubmissionQueueFilters;
  isLoading: boolean;
  errorMessage: string | null;
  autoEvaluatingAttemptId: string | null;
  onFiltersChange: (next: SubmissionQueueFilters) => void;
  onAutoEvaluate: (attemptId: string) => void;
}) {
  return (
    <section
      aria-label="Submission evaluation queue"
      className="rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Submission Queue</h2>
          <p className="text-xs text-slate-600">
            Review submitted attempts, run objective auto-evaluation, and complete manual grading.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search ?? ''}
              onChange={(event) => onFiltersChange({ ...filters, search: event.target.value })}
              placeholder="Search student, ID, or attempt..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pr-3 pl-8 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-200 focus:outline-none sm:w-64"
            />
          </div>

          <select
            aria-label="Filter by assessment"
            value={filters.assessmentId ?? ''}
            onChange={(event) =>
              onFiltersChange({ ...filters, assessmentId: event.target.value || undefined })
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-500 focus:ring-2 focus:ring-slate-200 focus:outline-none"
          >
            <option value="">All Assessments</option>
            {assessments.map((a) => (
              <option key={a.assessmentId} value={a.assessmentId}>
                {a.assessmentTitle}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-2">
        {STATUS_TABS.map((tab) => {
          const active = (filters.status ?? '') === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => onFiltersChange({ ...filters, status: tab.value })}
              className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="m-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800"
        >
          {errorMessage}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-medium text-slate-600 uppercase">
            <tr>
              <th className="px-4 py-3">Student</th>
              <th className="px-4 py-3">Assessment</th>
              <th className="px-4 py-3">Submitted</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Score</th>
              <th className="px-4 py-3">Pending</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                  Loading submission queue...
                </td>
              </tr>
            )}
            {!isLoading && items && items.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-500">
                  No submissions match the selected filters.
                </td>
              </tr>
            )}
            {!isLoading &&
              items?.map((item) => {
                const isRunningAuto = autoEvaluatingAttemptId === item.attemptId;
                const formattedDate = item.submittedAt
                  ? new Date(item.submittedAt).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })
                  : '—';

                return (
                  <tr key={item.attemptId} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.studentDisplayName}</p>
                      <p className="text-xs text-slate-500">{item.studentIdentifier}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-900">{item.assessmentTitle}</p>
                      <p className="font-mono text-[11px] text-slate-500">{item.attemptId}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formattedDate}</td>
                    <td className="px-4 py-3">
                      <EvaluationStatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatMarks(item.totalScore)} / {formatMarks(item.maxTotalMarks)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {item.pendingManualCount} / {item.totalQuestions}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {item.status !== 'FINALIZED' && (
                          <button
                            type="button"
                            disabled={isRunningAuto}
                            onClick={() => onAutoEvaluate(item.attemptId)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{isRunningAuto ? 'Grading...' : 'Auto-Eval'}</span>
                          </button>
                        )}
                        {item.evaluationId ? (
                          <Link
                            href={`/evaluations/${encodeURIComponent(item.evaluationId)}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                          >
                            <span>{item.status === 'FINALIZED' ? 'View' : 'Review'}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">Run Auto-Eval first</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

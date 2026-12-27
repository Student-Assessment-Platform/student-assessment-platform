'use client';

import { BarChart3, CheckCircle2, Clock, FileCheck2, Inbox, PenLine } from 'lucide-react';
import type { EvaluationDashboardSummaryDto } from '../types';

export function EvaluationDashboard({
  summary,
  isLoading,
}: {
  summary: EvaluationDashboardSummaryDto | undefined;
  isLoading: boolean;
}) {
  if (isLoading || !summary) {
    return (
      <section
        aria-label="Evaluation summary loading"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
          />
        ))}
      </section>
    );
  }

  const cards = [
    {
      label: 'Total Submissions',
      value: String(summary.totalSubmissions),
      icon: Inbox,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Pending',
      value: String(summary.pendingCount),
      icon: Clock,
      tone: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'In Progress',
      value: String(summary.inProgressCount),
      icon: PenLine,
      tone: 'text-sky-700 bg-sky-50',
    },
    {
      label: 'Ready to Finalize',
      value: String(summary.readyToFinalizeCount),
      icon: FileCheck2,
      tone: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Finalized',
      value: String(summary.finalizedCount),
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Avg. Finalized Score',
      value:
        summary.averageFinalizedPercentage !== null
          ? `${summary.averageFinalizedPercentage.toFixed(1)}%`
          : '—',
      icon: BarChart3,
      tone: 'text-slate-700 bg-slate-100',
    },
  ];

  return (
    <section aria-label="Evaluation dashboard summary" className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-600">{card.label}</p>
                <span className={`inline-flex rounded-lg p-1.5 ${card.tone}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {summary.assessments.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Assessment Grading Progress</h2>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            {summary.assessments.map((assessment) => {
              const total = Math.max(assessment.totalSubmissions, 1);
              const finalizedPct = Math.round((assessment.finalizedCount / total) * 100);
              const readyPct = Math.round((assessment.readyToFinalizeCount / total) * 100);
              const inProgressPct = Math.round((assessment.inProgressCount / total) * 100);

              return (
                <div
                  key={assessment.assessmentId}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {assessment.assessmentTitle}
                    </span>
                    <span className="text-xs text-slate-600">
                      {assessment.finalizedCount}/{assessment.totalSubmissions} finalized
                    </span>
                  </div>
                  <div
                    className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200"
                    role="img"
                    aria-label={`${assessment.assessmentTitle}: ${finalizedPct}% finalized, ${readyPct}% ready to finalize, ${inProgressPct}% in progress`}
                  >
                    <div
                      className="bg-emerald-500 transition-all"
                      style={{ width: `${finalizedPct}%` }}
                    />
                    <div
                      className="bg-indigo-500 transition-all"
                      style={{ width: `${readyPct}%` }}
                    />
                    <div
                      className="bg-sky-400 transition-all"
                      style={{ width: `${inProgressPct}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">
                    {assessment.pendingCount} pending · {assessment.inProgressCount} in progress ·{' '}
                    {assessment.readyToFinalizeCount} ready · {assessment.finalizedCount} finalized
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

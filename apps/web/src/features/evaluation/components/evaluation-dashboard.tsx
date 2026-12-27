'use client';

import { BarChart3, CheckCircle2, ClipboardCheck, Clock, Inbox, Lock } from 'lucide-react';
import type { EvaluationDashboardSummaryDto, EvaluationStatus } from '../types';

export function EvaluationDashboard({
  summary,
  isLoading,
  activeStatus = '',
  activeAssessmentId,
  onSelectStatus,
  onSelectAssessment,
}: {
  summary: EvaluationDashboardSummaryDto | undefined;
  isLoading: boolean;
  activeStatus?: EvaluationStatus | '';
  activeAssessmentId?: string;
  onSelectStatus?: (status: EvaluationStatus | '') => void;
  onSelectAssessment?: (assessmentId: string | undefined) => void;
}) {
  if (isLoading || !summary) {
    return (
      <section
        aria-label="Evaluation summary loading"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-[104px] animate-pulse rounded-3xl border border-border-soft/70 bg-surface-card p-4 shadow-soft-card"
          />
        ))}
      </section>
    );
  }

  const cards: Array<{
    label: string;
    value: string;
    icon: typeof Inbox;
    tone: string;
    filterStatus?: EvaluationStatus | '';
  }> = [
    {
      label: 'Total Submissions',
      value: String(summary.totalSubmissions),
      icon: Inbox,
      tone: 'bg-sky-tint text-sky-brand-dark',
      filterStatus: '',
    },
    {
      label: 'Pending',
      value: String(summary.pendingCount),
      icon: Clock,
      tone: 'bg-coral-tint text-coral-alert',
      filterStatus: 'PENDING',
    },
    {
      label: 'In Progress',
      value: String(summary.inProgressCount),
      icon: ClipboardCheck,
      tone: 'bg-gold-tint text-ink-navy',
      filterStatus: 'IN_PROGRESS',
    },
    {
      label: 'Ready to Finalize',
      value: String(summary.readyToFinalizeCount),
      icon: CheckCircle2,
      tone: 'bg-sky-tint text-sky-brand-dark',
      filterStatus: 'READY_TO_FINALIZE',
    },
    {
      label: 'Finalized',
      value: String(summary.finalizedCount),
      icon: Lock,
      tone: 'bg-mint-tint text-mint-dark',
      filterStatus: 'FINALIZED',
    },
    {
      label: 'Avg. Finalized Score',
      value:
        summary.averageFinalizedPercentage !== null
          ? `${summary.averageFinalizedPercentage.toFixed(1)}%`
          : '—',
      icon: BarChart3,
      tone: 'bg-mint-tint text-mint-dark',
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* 6 KPI Cards */}
      <section
        aria-label="Evaluation summary metrics"
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6"
      >
        {cards.map((card) => {
          const Icon = card.icon;
          const isInteractive = onSelectStatus && card.filterStatus !== undefined;
          const isSelected =
            isInteractive && activeStatus === card.filterStatus && card.filterStatus !== '';

          const cardClass = `flex flex-col justify-between gap-3 rounded-3xl border bg-surface-card p-4 text-left shadow-soft-card transition-all ${
            isSelected
              ? 'border-sky-brand ring-2 ring-sky-tint'
              : 'border-border-soft/70 hover:border-sky-brand/60'
          }`;

          if (isInteractive) {
            return (
              <button
                key={card.label}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onSelectStatus(
                    activeStatus === card.filterStatus ? '' : (card.filterStatus ?? ''),
                  )
                }
                className={cardClass}
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <span className="text-xs leading-snug font-medium text-ink-muted">
                    {card.label}
                  </span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                </div>
                <p className="font-display text-2xl font-extrabold text-ink-navy tabular-nums">
                  {card.value}
                </p>
              </button>
            );
          }

          return (
            <article
              key={card.label}
              className="flex flex-col justify-between gap-3 rounded-3xl border border-border-soft/70 bg-surface-card p-4 shadow-soft-card"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs leading-snug font-medium text-ink-muted">
                  {card.label}
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display text-2xl font-extrabold text-ink-navy tabular-nums">
                {card.value}
              </p>
            </article>
          );
        })}
      </section>

      {/* Assessment Grading Progress */}
      {summary.assessments.length > 0 && (
        <section aria-labelledby="progress-heading" className="flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="progress-heading" className="font-display text-lg font-bold text-ink-navy">
              Assessment Grading Progress
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-mint-dark" />
                Finalized
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-brand-dark" />
                Ready to Finalize
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gold-brand" />
                In Progress
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-border-soft" />
                Pending
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {summary.assessments.map((assessment) => {
              const total = Math.max(assessment.totalSubmissions, 1);
              const finalizedPct = (assessment.finalizedCount / total) * 100;
              const readyPct = (assessment.readyToFinalizeCount / total) * 100;
              const inProgressPct = (assessment.inProgressCount / total) * 100;
              const pendingPct = (assessment.pendingCount / total) * 100;
              const isSelected = activeAssessmentId === assessment.assessmentId;

              const content = (
                <>
                  <div className="flex w-full items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-ink-navy">
                      {assessment.assessmentTitle}
                    </h3>
                    <span className="shrink-0 text-xs font-bold text-ink-navy tabular-nums">
                      {assessment.finalizedCount} / {assessment.totalSubmissions} finalized
                    </span>
                  </div>
                  <div
                    className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
                    role="img"
                    aria-label={`${assessment.finalizedCount} finalized, ${assessment.readyToFinalizeCount} ready, ${assessment.inProgressCount} in progress, ${assessment.pendingCount} pending`}
                  >
                    <div className="h-full bg-mint-dark" style={{ width: `${finalizedPct}%` }} />
                    <div className="h-full bg-sky-brand-dark" style={{ width: `${readyPct}%` }} />
                    <div className="h-full bg-gold-brand" style={{ width: `${inProgressPct}%` }} />
                    <div className="h-full bg-border-soft" style={{ width: `${pendingPct}%` }} />
                  </div>
                  <p className="text-xs text-ink-muted tabular-nums">
                    {assessment.finalizedCount} Finalized • {assessment.readyToFinalizeCount} Ready
                    • {assessment.inProgressCount} In Progress • {assessment.pendingCount} Pending
                  </p>
                </>
              );

              if (onSelectAssessment) {
                return (
                  <button
                    key={assessment.assessmentId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() =>
                      onSelectAssessment(isSelected ? undefined : assessment.assessmentId)
                    }
                    className={`flex flex-col gap-3 rounded-3xl border bg-surface-card p-5 text-left shadow-soft-card transition-all ${
                      isSelected
                        ? 'border-sky-brand ring-2 ring-sky-tint'
                        : 'border-border-soft/70 hover:border-sky-brand/60'
                    }`}
                  >
                    {content}
                  </button>
                );
              }

              return (
                <article
                  key={assessment.assessmentId}
                  className="flex flex-col gap-3 rounded-3xl border border-border-soft/70 bg-surface-card p-5 shadow-soft-card"
                >
                  {content}
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

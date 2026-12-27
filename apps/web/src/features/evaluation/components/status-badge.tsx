'use client';

import { cva } from 'class-variance-authority';
import { clsx } from 'clsx';
import { CheckCircle2, Clock, Lock, PenLine, Sparkles } from 'lucide-react';
import { formatStatusLabel } from '../schemas';
import type { EvaluationStatus, QuestionEvaluationSource } from '../types';

const statusBadgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      status: {
        PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
        IN_PROGRESS: 'border-sky-200 bg-sky-50 text-sky-800',
        READY_TO_FINALIZE: 'border-indigo-200 bg-indigo-50 text-indigo-800',
        FINALIZED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      },
    },
  },
);

export function EvaluationStatusBadge({
  status,
  className,
}: {
  status: EvaluationStatus;
  className?: string;
}) {
  const Icon =
    status === 'FINALIZED'
      ? Lock
      : status === 'READY_TO_FINALIZE'
        ? CheckCircle2
        : status === 'IN_PROGRESS'
          ? PenLine
          : Clock;

  return (
    <span className={clsx(statusBadgeVariants({ status }), className)}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{formatStatusLabel(status)}</span>
    </span>
  );
}

export function GradingSourceBadge({ source }: { source: QuestionEvaluationSource }) {
  const styles: Record<QuestionEvaluationSource, string> = {
    AUTO: 'border-slate-200 bg-slate-100 text-slate-700',
    MANUAL: 'border-violet-200 bg-violet-50 text-violet-700',
    HYBRID: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  };
  const label: Record<QuestionEvaluationSource, string> = {
    AUTO: 'Auto-Graded',
    MANUAL: 'Manual',
    HYBRID: 'Reviewed',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium',
        styles[source],
      )}
    >
      {source === 'AUTO' ? (
        <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <PenLine className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{label[source]}</span>
    </span>
  );
}

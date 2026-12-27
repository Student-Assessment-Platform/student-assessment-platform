'use client';

import { cva } from 'class-variance-authority';
import { clsx } from 'clsx';
import { CheckCircle2, Clock, Lock, PenLine } from 'lucide-react';
import { formatStatusLabel } from '../schemas';
import type { EvaluationStatus, QuestionEvaluationSource } from '../types';

const statusBadgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap',
  {
    variants: {
      status: {
        PENDING: 'bg-coral-tint text-red-700',
        IN_PROGRESS: 'bg-gold-tint text-ink-navy',
        READY_TO_FINALIZE: 'bg-sky-tint text-sky-brand-dark',
        FINALIZED: 'bg-mint-tint text-mint-dark',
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
    AUTO: 'bg-mint-tint text-mint-dark',
    MANUAL: 'border border-border-soft bg-surface-subtle text-ink-muted',
    HYBRID: 'bg-sky-tint text-sky-brand-dark',
  };
  const label: Record<QuestionEvaluationSource, string> = {
    AUTO: 'Auto-Graded',
    MANUAL: 'Manual',
    HYBRID: 'Reviewed',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold',
        styles[source],
      )}
    >
      {label[source]}
    </span>
  );
}

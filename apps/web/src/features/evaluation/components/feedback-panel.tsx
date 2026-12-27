'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AlertTriangle, Check, Lock } from 'lucide-react';
import { formatMarks, overallFeedbackSchema, type OverallFeedbackFormValues } from '../schemas';
import type { EvaluationReviewDto, OverallFeedbackPayload } from '../types';

export function FeedbackAndFinalizePanel({
  evaluation,
  isSavingFeedback,
  isFinalizing,
  feedbackError,
  finalizeError,
  onSaveFeedback,
  onFinalize,
}: {
  evaluation: EvaluationReviewDto;
  isSavingFeedback: boolean;
  isFinalizing: boolean;
  feedbackError: string | null;
  finalizeError: string | null;
  onSaveFeedback: (payload: OverallFeedbackPayload) => Promise<void>;
  onFinalize: (overallFeedback: string | null) => Promise<void>;
}) {
  const [confirmingFinalize, setConfirmingFinalize] = useState(false);
  const [justSavedFeedback, setJustSavedFeedback] = useState(false);
  const isFinalized = evaluation.status === 'FINALIZED';
  const canFinalize = !isFinalized && evaluation.pendingManualCount === 0;
  const projectedPass = evaluation.totalScore >= evaluation.passingMarks;

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isDirty },
  } = useForm<OverallFeedbackFormValues>({
    resolver: zodResolver(overallFeedbackSchema),
    mode: 'onChange',
    defaultValues: {
      overallFeedback: evaluation.overallFeedback ?? '',
    },
  });

  useEffect(() => {
    reset({ overallFeedback: evaluation.overallFeedback ?? '' });
  }, [evaluation.overallFeedback, reset]);

  useEffect(() => {
    if (isDirty) setJustSavedFeedback(false);
  }, [isDirty]);

  const submitFeedback = handleSubmit(async (values) => {
    const trimmed = values.overallFeedback.trim();
    await onSaveFeedback({ overallFeedback: trimmed.length > 0 ? trimmed : null });
    setJustSavedFeedback(true);
  });

  const handleConfirmFinalize = async () => {
    const raw = getValues('overallFeedback').trim();
    await onFinalize(raw.length > 0 ? raw : null);
    setConfirmingFinalize(false);
  };

  return (
    <aside
      aria-label="Evaluation summary"
      className="flex w-full shrink-0 flex-col gap-5 rounded-3xl border border-border-soft/70 bg-surface-card p-6 shadow-soft-card xl:sticky xl:top-6 xl:w-[340px]"
    >
      <h2 className="font-display text-lg font-bold text-ink-navy">Evaluation Summary</h2>

      <div className="flex flex-col gap-2.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Objective (Auto)</span>
          <span className="font-bold text-ink-navy tabular-nums">
            {formatMarks(evaluation.autoScore)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Manual / Reviewed</span>
          <span className="font-bold text-ink-navy tabular-nums">
            {formatMarks(evaluation.manualScore)}
          </span>
        </div>
        <div className="my-1 border-t border-border-soft" />
        <div className="flex items-center justify-between">
          <span className="font-bold text-ink-navy">Total Score</span>
          <span className="font-display text-xl font-extrabold text-ink-navy tabular-nums">
            {formatMarks(evaluation.totalScore)} / {formatMarks(evaluation.maxTotalMarks)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-ink-muted">Passing Threshold</span>
          <span className="font-semibold text-ink-navy tabular-nums">
            {formatMarks(evaluation.passingMarks)}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-ink-muted">Outcome Projection</span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-bold ${
              isFinalized
                ? evaluation.passed
                  ? 'bg-mint-tint text-mint-dark'
                  : 'bg-coral-tint text-red-700'
                : projectedPass
                  ? 'bg-mint-tint text-mint-dark'
                  : 'bg-coral-tint text-red-700'
            }`}
          >
            {isFinalized
              ? evaluation.passed
                ? 'Passed'
                : 'Below Passing'
              : projectedPass
                ? 'Projected Pass'
                : 'Below Passing'}
          </span>
        </div>
      </div>

      {/* Overall Feedback */}
      <form
        onSubmit={(event) => {
          void submitFeedback(event);
        }}
        className="flex flex-col gap-2.5 border-t border-border-soft pt-4"
        noValidate
      >
        <label
          htmlFor="overall-feedback"
          className="text-[11px] font-bold tracking-wider text-ink-muted uppercase"
        >
          Overall Feedback (Plain Text)
        </label>
        <textarea
          id="overall-feedback"
          rows={4}
          disabled={isFinalized || isSavingFeedback}
          placeholder="Summarize strengths, areas for improvement, and evaluation notes..."
          {...register('overallFeedback')}
          className="w-full rounded-2xl border border-border-soft bg-surface-subtle px-3.5 py-2.5 text-xs text-ink-navy placeholder:text-ink-muted focus:ring-2 focus:ring-sky-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-75"
        />
        {errors.overallFeedback && (
          <p role="alert" className="text-xs font-medium text-coral-alert">
            {errors.overallFeedback.message}
          </p>
        )}
        {feedbackError && (
          <p role="alert" className="text-xs font-semibold text-coral-alert">
            {feedbackError}
          </p>
        )}
        {!isFinalized && (
          <button
            type="submit"
            disabled={isSavingFeedback}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-border-soft bg-surface-subtle py-2.5 text-xs font-bold text-ink-navy transition-colors hover:border-sky-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSavingFeedback ? (
              <span>Saving Feedback...</span>
            ) : justSavedFeedback && !isDirty ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Feedback Saved</span>
              </>
            ) : (
              <span>Save Feedback</span>
            )}
          </button>
        )}
      </form>

      {/* Finalization Section */}
      <div className="flex flex-col gap-3 border-t border-border-soft pt-4">
        {isFinalized ? (
          <div className="flex flex-col gap-2 rounded-2xl border border-mint-dark/30 bg-mint-tint p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-mint-dark">
              <Lock className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>Evaluation Finalized</span>
            </div>
            <p className="font-mono text-xs text-ink-navy">
              Locked on{' '}
              {evaluation.finalizedAt
                ? new Date(evaluation.finalizedAt).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })
                : '—'}
            </p>
            <p className="text-xs leading-relaxed text-ink-muted">
              This record is the authoritative source for Results &amp; Analytics.
            </p>
          </div>
        ) : confirmingFinalize ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border-soft bg-surface-subtle p-4">
            <h3 className="font-display text-sm font-bold text-ink-navy">Confirm Finalization</h3>
            <p className="text-xs leading-relaxed text-ink-muted">
              Finalizing locks all question marks and feedback inside a transaction so Results &amp;
              Analytics receives an immutable authoritative score. Proceed?
            </p>
            {finalizeError && (
              <p role="alert" className="text-xs font-semibold text-coral-alert">
                {finalizeError}
              </p>
            )}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={isFinalizing}
                onClick={() => {
                  void handleConfirmFinalize();
                }}
                className="w-full rounded-full bg-gold-brand py-2.5 text-xs font-bold text-ink-navy transition-colors hover:bg-gold-brand-hover disabled:opacity-50"
              >
                {isFinalizing ? 'Finalizing...' : 'Confirm & Lock'}
              </button>
              <button
                type="button"
                disabled={isFinalizing}
                onClick={() => setConfirmingFinalize(false)}
                className="w-full rounded-full border border-border-soft bg-surface-card py-2 text-xs font-semibold text-ink-navy transition-colors hover:bg-surface-subtle"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {evaluation.pendingManualCount > 0 && (
              <div className="flex items-start gap-2 rounded-2xl border border-gold-soft bg-gold-tint p-3.5 text-xs text-ink-navy">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {evaluation.pendingManualCount} question(s) still need marks before you can
                  finalize this evaluation.
                </span>
              </div>
            )}
            {finalizeError && (
              <p role="alert" className="text-xs font-semibold text-coral-alert">
                {finalizeError}
              </p>
            )}
            <button
              type="button"
              disabled={!canFinalize || isFinalizing}
              onClick={() => setConfirmingFinalize(true)}
              className={`w-full rounded-full py-2.5 text-xs font-bold transition-colors ${
                canFinalize
                  ? 'bg-gold-brand text-ink-navy hover:bg-gold-brand-hover'
                  : 'cursor-not-allowed bg-surface-subtle text-ink-muted'
              }`}
            >
              Finalize Evaluation
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

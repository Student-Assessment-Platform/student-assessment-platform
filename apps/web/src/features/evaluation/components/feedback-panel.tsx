'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { AlertTriangle, CheckCircle2, Lock, Save, ShieldCheck } from 'lucide-react';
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
  const isFinalized = evaluation.status === 'FINALIZED';
  const canFinalize = !isFinalized && evaluation.pendingManualCount === 0;
  const projectedPass = evaluation.totalScore >= evaluation.passingMarks;

  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors },
  } = useForm<OverallFeedbackFormValues>({
    resolver: zodResolver(overallFeedbackSchema),
    defaultValues: {
      overallFeedback: evaluation.overallFeedback ?? '',
    },
  });

  useEffect(() => {
    reset({ overallFeedback: evaluation.overallFeedback ?? '' });
  }, [evaluation.overallFeedback, reset]);

  const submitFeedback = handleSubmit(async (values) => {
    const trimmed = values.overallFeedback.trim();
    await onSaveFeedback({ overallFeedback: trimmed.length > 0 ? trimmed : null });
  });

  const handleConfirmFinalize = async () => {
    const raw = getValues('overallFeedback').trim();
    await onFinalize(raw.length > 0 ? raw : null);
    setConfirmingFinalize(false);
  };

  return (
    <aside
      aria-label="Score summary, feedback, and finalization"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Evaluation Summary</h2>
        {isFinalized && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Locked
          </span>
        )}
      </div>

      <dl className="space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-slate-600">Objective (Auto)</dt>
          <dd className="font-medium text-slate-900">{formatMarks(evaluation.autoScore)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-600">Manual / Reviewed</dt>
          <dd className="font-medium text-slate-900">{formatMarks(evaluation.manualScore)}</dd>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 pt-2">
          <dt className="font-semibold text-slate-900">Total Score</dt>
          <dd className="text-lg font-bold text-slate-900">
            {formatMarks(evaluation.totalScore)} / {formatMarks(evaluation.maxTotalMarks)}
          </dd>
        </div>
        <div className="flex items-center justify-between text-xs">
          <dt className="text-slate-500">Passing Threshold</dt>
          <dd className="font-medium text-slate-700">
            {formatMarks(evaluation.passingMarks)} (
            <span className={projectedPass ? 'text-emerald-700' : 'text-rose-700'}>
              {isFinalized
                ? evaluation.passed
                  ? 'Passed'
                  : 'Below Passing'
                : projectedPass
                  ? 'Projected Pass'
                  : 'Below Passing'}
            </span>
            )
          </dd>
        </div>
      </dl>

      <form
        onSubmit={(event) => {
          void submitFeedback(event);
        }}
        className="space-y-2"
        noValidate
      >
        <label
          htmlFor="overall-feedback-input"
          className="block text-xs font-semibold text-slate-700 uppercase"
        >
          Overall Feedback (Plain Text)
        </label>
        <textarea
          id="overall-feedback-input"
          rows={4}
          disabled={isFinalized || isSavingFeedback}
          placeholder="Summarize strengths, areas for improvement, and evaluation notes..."
          {...register('overallFeedback')}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-200 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
        />
        {errors.overallFeedback && (
          <p role="alert" className="text-xs text-rose-700">
            {errors.overallFeedback.message}
          </p>
        )}
        {feedbackError && (
          <p role="alert" className="text-xs font-medium text-rose-700">
            {feedbackError}
          </p>
        )}
        {!isFinalized && (
          <button
            type="submit"
            disabled={isSavingFeedback}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSavingFeedback ? 'Saving Feedback...' : 'Save Feedback'}</span>
          </button>
        )}
      </form>

      <div className="border-t border-slate-200 pt-4">
        {isFinalized ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
            <p className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Evaluation Finalized</span>
            </p>
            <p className="mt-1">
              Locked on{' '}
              {evaluation.finalizedAt
                ? new Date(evaluation.finalizedAt).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })
                : '—'}
              . This record is the authoritative source for Team I (Results & Analytics).
            </p>
          </div>
        ) : (
          <>
            {evaluation.pendingManualCount > 0 && (
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {evaluation.pendingManualCount} question(s) still need marks before you can
                    finalize this evaluation.
                  </span>
                </p>
              </div>
            )}

            {finalizeError && (
              <p role="alert" className="mb-2 text-xs font-medium text-rose-700">
                {finalizeError}
              </p>
            )}

            {!confirmingFinalize ? (
              <button
                type="button"
                disabled={!canFinalize || isFinalizing}
                onClick={() => setConfirmingFinalize(true)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>Finalize Evaluation</span>
              </button>
            ) : (
              <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                <p className="font-semibold">Confirm Finalization</p>
                <p>
                  Finalizing locks all question marks and feedback inside a transaction so Team I
                  receives an immutable authoritative score. Proceed?
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isFinalizing}
                    onClick={() => {
                      void handleConfirmFinalize();
                    }}
                    className="flex-1 rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    {isFinalizing ? 'Finalizing...' : 'Confirm & Lock'}
                  </button>
                  <button
                    type="button"
                    disabled={isFinalizing}
                    onClick={() => setConfirmingFinalize(false)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  );
}

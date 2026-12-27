'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Clock, Lock, PlayCircle, ShieldAlert } from 'lucide-react';
import { isEvaluationMockMode } from '../api/evaluation-client';
import {
  useAutoEvaluateMutation,
  useEvaluationDetail,
  useFinalizeEvaluationMutation,
  useGradeQuestionMutation,
  useSaveFeedbackMutation,
} from '../hooks/use-evaluation-queries';
import { formatMarks } from '../schemas';
import type { ManualGradePayload, OverallFeedbackPayload } from '../types';
import { AnswerReviewCard } from './answer-review-card';
import { FeedbackAndFinalizePanel } from './feedback-panel';
import { EvaluationStatusBadge } from './status-badge';

export function EvaluationReviewView({ evaluationId }: { evaluationId: string }) {
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [questionErrors, setQuestionErrors] = useState<Record<string, string | null>>({});
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const [autoEvalError, setAutoEvalError] = useState<string | null>(null);

  const detailQuery = useEvaluationDetail(evaluationId);
  const autoEvalMutation = useAutoEvaluateMutation();
  const gradeMutation = useGradeQuestionMutation(evaluationId);
  const feedbackMutation = useSaveFeedbackMutation(evaluationId);
  const finalizeMutation = useFinalizeEvaluationMutation(evaluationId);

  const mockMode = isEvaluationMockMode();

  if (detailQuery.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </main>
    );
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
          <h1 className="text-lg font-semibold">Unable to Load Evaluation</h1>
          <p className="mt-1 text-sm">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : 'The requested evaluation record could not be found.'}
          </p>
          <Link
            href="/evaluations"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Evaluation Queue</span>
          </Link>
        </div>
      </main>
    );
  }

  const evaluation = detailQuery.data;
  const isFinalized = evaluation.status === 'FINALIZED';

  const handleSaveGrade = async (questionId: string, payload: ManualGradePayload) => {
    setQuestionErrors((prev) => ({ ...prev, [questionId]: null }));
    setSavingQuestionId(questionId);
    try {
      await gradeMutation.mutateAsync({ questionId, payload });
    } catch (error) {
      setQuestionErrors((prev) => ({
        ...prev,
        [questionId]: error instanceof Error ? error.message : 'Failed to save marks.',
      }));
    } finally {
      setSavingQuestionId(null);
    }
  };

  const handleSaveFeedback = async (payload: OverallFeedbackPayload) => {
    setFeedbackError(null);
    try {
      await feedbackMutation.mutateAsync(payload);
    } catch (error) {
      setFeedbackError(error instanceof Error ? error.message : 'Failed to save feedback.');
    }
  };

  const handleFinalize = async (overallFeedback: string | null) => {
    setFinalizeError(null);
    try {
      await finalizeMutation.mutateAsync(overallFeedback);
    } catch (error) {
      setFinalizeError(error instanceof Error ? error.message : 'Finalization failed.');
    }
  };

  const handleAutoEvaluate = async () => {
    setAutoEvalError(null);
    try {
      await autoEvalMutation.mutateAsync(evaluation.attemptId);
    } catch (error) {
      setAutoEvalError(error instanceof Error ? error.message : 'Auto-evaluation failed.');
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/evaluations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Evaluation Queue</span>
        </Link>

        {!isFinalized && (
          <button
            type="button"
            disabled={autoEvalMutation.isPending}
            onClick={() => {
              void handleAutoEvaluate();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
            <span>
              {autoEvalMutation.isPending
                ? 'Running Auto-Evaluation...'
                : 'Re-run Objective Auto-Eval'}
            </span>
          </button>
        )}
      </div>

      {mockMode && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Mock Adapter Preview Mode — changes stay in memory until backend API and PostgreSQL are
            connected.
          </span>
        </div>
      )}

      {autoEvalError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800"
        >
          {autoEvalError}
        </div>
      )}

      <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                {evaluation.studentDisplayName}
              </h1>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                {evaluation.studentIdentifier}
              </span>
              <EvaluationStatusBadge status={evaluation.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {evaluation.assessmentTitle} · Attempt{' '}
              <span className="font-mono text-xs text-slate-700">{evaluation.attemptId}</span>
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-right">
            <p className="text-[11px] font-medium text-slate-500 uppercase">Current Total</p>
            <p className="text-xl font-bold text-slate-900">
              {formatMarks(evaluation.totalScore)} / {formatMarks(evaluation.maxTotalMarks)}
            </p>
          </div>
        </div>

        {isFinalized && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>This evaluation is finalized and locked. Marks and feedback are read-only.</span>
          </div>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <nav
            aria-label="Question navigator"
            className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
          >
            <span className="mr-1 text-xs font-semibold text-slate-600 uppercase">Questions:</span>
            {evaluation.questions.map((q) => {
              const graded = q.awardedMarks !== null;
              return (
                <a
                  key={q.questionId}
                  href={`#question-${q.questionId}`}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    graded
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                      : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  }`}
                >
                  {graded ? (
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Clock className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>Q{q.orderIndex}</span>
                </a>
              );
            })}
          </nav>

          {evaluation.questions.map((question) => (
            <AnswerReviewCard
              key={question.questionId}
              question={question}
              isFinalized={isFinalized}
              isSaving={savingQuestionId === question.questionId}
              errorMessage={questionErrors[question.questionId] ?? null}
              onSaveGrade={handleSaveGrade}
            />
          ))}
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <FeedbackAndFinalizePanel
            evaluation={evaluation}
            isSavingFeedback={feedbackMutation.isPending}
            isFinalizing={finalizeMutation.isPending}
            feedbackError={feedbackError}
            finalizeError={finalizeError}
            onSaveFeedback={handleSaveFeedback}
            onFinalize={handleFinalize}
          />
        </div>
      </div>
    </main>
  );
}

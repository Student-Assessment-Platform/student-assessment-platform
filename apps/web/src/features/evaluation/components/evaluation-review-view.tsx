'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Clock, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { isEvaluationMockMode } from '../api/evaluation-client';
import {
  useAutoEvaluateMutation,
  useEvaluationDashboard,
  useEvaluationDetail,
  useFinalizeEvaluationMutation,
  useGradeQuestionMutation,
  useSaveFeedbackMutation,
} from '../hooks/use-evaluation-queries';
import { formatMarks } from '../schemas';
import type { ManualGradePayload, OverallFeedbackPayload } from '../types';
import { AnswerReviewCard } from './answer-review-card';
import { EvaluationShell } from './evaluation-shell';
import { FeedbackAndFinalizePanel } from './feedback-panel';
import { EvaluationStatusBadge } from './status-badge';

export function EvaluationReviewView({ evaluationId }: { evaluationId: string }) {
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [questionErrors, setQuestionErrors] = useState<Record<string, string | null>>({});
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const [autoEvalError, setAutoEvalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dashboardQuery = useEvaluationDashboard();
  const detailQuery = useEvaluationDetail(evaluationId);
  const autoEvalMutation = useAutoEvaluateMutation();
  const gradeMutation = useGradeQuestionMutation(evaluationId);
  const feedbackMutation = useSaveFeedbackMutation(evaluationId);
  const finalizeMutation = useFinalizeEvaluationMutation(evaluationId);

  const mockMode = isEvaluationMockMode();
  const pendingCount = dashboardQuery.data?.pendingCount;

  if (detailQuery.isLoading) {
    return (
      <EvaluationShell
        breadcrumbLabel="Answer Review & Manual Grading"
        breadcrumbParentHref="/evaluations"
        pendingCount={pendingCount}
      >
        <div className="h-32 animate-pulse rounded-3xl border border-border-soft bg-surface-card shadow-soft-card" />
        <div className="h-64 animate-pulse rounded-3xl border border-border-soft bg-surface-card shadow-soft-card" />
      </EvaluationShell>
    );
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <EvaluationShell
        breadcrumbLabel="Answer Review & Manual Grading"
        breadcrumbParentHref="/evaluations"
        pendingCount={pendingCount}
      >
        <div className="rounded-3xl border border-coral-alert/30 bg-coral-tint p-6 text-red-900 shadow-soft-card">
          <h1 className="font-display text-lg font-bold">Unable to load evaluation</h1>
          <p className="mt-1 text-sm">
            {detailQuery.error instanceof Error
              ? detailQuery.error.message
              : 'The requested evaluation record could not be found.'}
          </p>
          <Link
            href="/evaluations"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-surface-card px-4 py-2 text-xs font-semibold text-ink-navy shadow-soft-pill hover:border-sky-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Evaluation Queue</span>
          </Link>
        </div>
      </EvaluationShell>
    );
  }

  const evaluation = detailQuery.data;
  const isFinalized = evaluation.status === 'FINALIZED';
  const submittedLabel = evaluation.submittedAt
    ? new Date(evaluation.submittedAt).toLocaleString(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '—';

  const handleSaveGrade = async (questionId: string, payload: ManualGradePayload) => {
    setQuestionErrors((prev) => ({ ...prev, [questionId]: null }));
    setToastMessage(null);
    setSavingQuestionId(questionId);
    try {
      await gradeMutation.mutateAsync({ questionId, payload });
      setToastMessage('Marks saved. Totals recomputed server-side.');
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
    setToastMessage(null);
    try {
      await feedbackMutation.mutateAsync(payload);
      setToastMessage('Overall plain-text feedback saved.');
    } catch (error) {
      setFeedbackError(error instanceof Error ? error.message : 'Failed to save feedback.');
    }
  };

  const handleFinalize = async (overallFeedback: string | null) => {
    setFinalizeError(null);
    setToastMessage(null);
    try {
      await finalizeMutation.mutateAsync(overallFeedback);
      setToastMessage(
        'Evaluation finalized and locked. Authoritative score ready for Results & Analytics.',
      );
    } catch (error) {
      setFinalizeError(error instanceof Error ? error.message : 'Finalization failed.');
    }
  };

  const handleAutoEvaluate = async () => {
    setAutoEvalError(null);
    setToastMessage(null);
    try {
      await autoEvalMutation.mutateAsync(evaluation.attemptId);
      setToastMessage('Objective auto-evaluation re-run completed.');
    } catch (error) {
      setAutoEvalError(error instanceof Error ? error.message : 'Auto-evaluation failed.');
    }
  };

  return (
    <EvaluationShell
      breadcrumbLabel="Answer Review & Manual Grading"
      breadcrumbParentHref="/evaluations"
      statusPillText={`${evaluation.attemptId} • ${evaluation.assessmentId}`}
      pendingCount={pendingCount}
      onNotificationClick={() => {
        setToastMessage(
          `${evaluation.pendingManualCount} question(s) awaiting manual marks on ${evaluation.attemptId}.`,
        );
      }}
    >
      {/* 1. Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/evaluations"
          className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface-card px-4 py-2 text-xs font-semibold text-ink-navy shadow-soft-pill transition-colors hover:border-sky-brand"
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
            className="inline-flex items-center gap-2 rounded-full border border-border-soft bg-surface-card px-4 py-2 text-xs font-semibold text-ink-navy shadow-soft-pill transition-colors hover:border-sky-brand disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 text-sky-brand-dark ${
                autoEvalMutation.isPending ? 'animate-spin' : ''
              }`}
              aria-hidden="true"
            />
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
          className="flex items-center gap-2 rounded-2xl border border-gold-soft bg-gold-tint px-4 py-2.5 text-xs text-ink-navy"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Mock Adapter Preview Mode — changes stay in memory until backend API and PostgreSQL are
            connected.
          </span>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl bg-mint-tint p-3.5 text-xs font-semibold text-mint-dark"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {autoEvalError && (
        <div
          role="alert"
          className="rounded-2xl border border-coral-alert/30 bg-coral-tint px-4 py-2.5 text-xs font-semibold text-red-800"
        >
          {autoEvalError}
        </div>
      )}

      {/* 2. Submission Header Card */}
      <section
        aria-label="Submission details"
        className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-border-soft/70 bg-surface-card p-5 shadow-soft-card sm:p-6"
      >
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-xl font-extrabold text-ink-navy sm:text-2xl">
              {evaluation.studentDisplayName}
            </h1>
            <span className="rounded-full border border-border-soft bg-surface-subtle px-2.5 py-0.5 font-mono text-xs font-semibold text-ink-navy">
              {evaluation.studentIdentifier}
            </span>
            <EvaluationStatusBadge status={evaluation.status} />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
            <span className="font-semibold text-ink-navy">{evaluation.assessmentTitle}</span>
            <span className="font-mono">Attempt: {evaluation.attemptId}</span>
            <span className="tabular-nums">Submitted: {submittedLabel}</span>
          </div>
          {isFinalized && (
            <p className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-mint-tint px-3 py-1 text-xs font-semibold text-mint-dark">
              <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                This evaluation is finalized and locked. Marks and feedback are read-only.
              </span>
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end rounded-2xl border border-border-soft bg-surface-subtle px-5 py-3">
          <span className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Current Total
          </span>
          <p className="font-display text-2xl font-extrabold text-ink-navy tabular-nums sm:text-3xl">
            {formatMarks(evaluation.totalScore)} / {formatMarks(evaluation.maxTotalMarks)}
          </p>
        </div>
      </section>

      {/* Two-Column Workspace */}
      <div className="flex flex-col items-start gap-6 xl:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-5">
          {/* 3. Question Navigator */}
          <nav
            aria-label="Question navigator"
            className="flex flex-wrap items-center gap-3 rounded-3xl border border-border-soft/70 bg-surface-card px-5 py-3.5 shadow-soft-card"
          >
            <span className="text-xs font-bold tracking-wider text-ink-muted uppercase">
              Questions:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {evaluation.questions.map((q) => {
                const graded = q.awardedMarks !== null;
                return (
                  <a
                    key={q.questionId}
                    href={`#question-${q.questionId}`}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-opacity hover:opacity-90 ${
                      graded ? 'bg-mint-tint text-mint-dark' : 'bg-gold-tint text-ink-navy'
                    }`}
                  >
                    <span>Q{q.orderIndex}</span>
                    {graded ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </a>
                );
              })}
            </div>
          </nav>

          {/* 4. Question Review Cards */}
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

        {/* 5. Sticky Right Sidebar */}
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
    </EvaluationShell>
  );
}

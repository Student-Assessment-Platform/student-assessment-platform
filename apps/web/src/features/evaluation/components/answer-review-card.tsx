'use client';

import { CheckCircle2, XCircle } from 'lucide-react';
import { formatMarks, formatQuestionTypeLabel } from '../schemas';
import type { ManualGradePayload, QuestionReviewItem } from '../types';
import { ManualGradingForm } from './manual-grading-form';
import { GradingSourceBadge } from './status-badge';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function AnswerReviewCard({
  question,
  isActive = false,
  isFinalized,
  isSaving,
  errorMessage,
  onSaveGrade,
}: {
  question: QuestionReviewItem;
  isActive?: boolean;
  isFinalized: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  onSaveGrade: (questionId: string, payload: ManualGradePayload) => Promise<void>;
}) {
  const isObjective =
    question.questionType === 'SINGLE_CHOICE' ||
    question.questionType === 'MULTI_SELECT' ||
    question.questionType === 'TRUE_FALSE';

  const selectedSet = new Set(question.studentSelectedOptionIds);
  const needsGrading = question.awardedMarks === null;

  return (
    <article
      id={`question-${question.questionId}`}
      tabIndex={-1}
      className={`flex scroll-mt-6 flex-col gap-4 rounded-3xl border bg-surface-card p-6 shadow-soft-card transition-all focus:outline-none ${
        isActive ? 'border-sky-brand ring-2 ring-sky-tint' : 'border-border-soft/70'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-bold text-ink-navy">
            Question {question.orderIndex}
          </span>
          <span className="rounded-full bg-sky-tint px-2.5 py-0.5 text-xs font-bold text-sky-brand-dark">
            {formatQuestionTypeLabel(question.questionType)}
          </span>
          <GradingSourceBadge source={question.source} />
          {needsGrading && (
            <span className="rounded-full bg-gold-tint px-2.5 py-0.5 text-xs font-bold text-ink-navy">
              Awaiting Grade
            </span>
          )}
        </div>
        <span className="text-sm font-extrabold text-ink-navy tabular-nums">
          Marks: {formatMarks(question.awardedMarks)} / {formatMarks(question.maxMarks)}
        </span>
      </div>

      {/* Plain-text rendering only — never dangerouslySetInnerHTML */}
      <p className="text-sm leading-relaxed font-semibold text-ink-navy">{question.prompt}</p>

      {isObjective ? (
        <div className="flex flex-col gap-2.5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {question.options.map((opt, idx) => {
              const selected = selectedSet.has(opt.id);
              const prefix =
                question.questionType === 'SINGLE_CHOICE'
                  ? `${OPTION_LETTERS[idx] ?? idx + 1}. `
                  : '';

              const tone = opt.isCorrect
                ? 'border-mint-dark/40 bg-mint-tint font-bold text-mint-dark'
                : selected
                  ? 'border-coral-alert/40 bg-coral-tint font-bold text-red-700'
                  : 'border-border-soft bg-surface-subtle font-medium text-ink-muted';

              return (
                <div
                  key={opt.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-3 text-xs ${tone}`}
                >
                  <span>
                    {prefix}
                    {opt.text}
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px]">
                    {opt.isCorrect && selected ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Student &amp; Key</span>
                      </>
                    ) : opt.isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Correct Key</span>
                      </>
                    ) : selected ? (
                      <>
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Selected</span>
                      </>
                    ) : question.questionType === 'MULTI_SELECT' ? (
                      <span>Not Selected</span>
                    ) : null}
                  </span>
                </div>
              );
            })}
          </div>

          {question.studentSelectedOptionIds.length === 0 && (
            <p className="rounded-2xl border border-gold-soft bg-gold-tint px-3.5 py-2 text-xs text-ink-navy">
              Student left this question unanswered (auto-scored as 0).
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2 rounded-2xl border border-border-soft bg-surface-subtle p-4">
            <span className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
              Student Response
            </span>
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-ink-navy sm:text-sm">
              {question.studentTextAnswer?.trim() || 'No response submitted.'}
            </p>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-sky-brand/30 bg-sky-tint/50 p-4">
            <span className="text-[11px] font-bold tracking-wider text-sky-brand-dark uppercase">
              Reference Answer Key (Faculty Only)
            </span>
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-ink-navy sm:text-sm">
              {question.referenceAnswer?.trim() || 'No reference key provided.'}
            </p>
          </div>
        </div>
      )}

      <ManualGradingForm
        questionId={question.questionId}
        maxMarks={question.maxMarks}
        awardedMarks={question.awardedMarks}
        remarks={question.remarks}
        emphasizePrimary={needsGrading || !isObjective}
        disabled={isFinalized}
        isSaving={isSaving}
        errorMessage={errorMessage}
        onSave={(payload) => onSaveGrade(question.questionId, payload)}
      />
    </article>
  );
}

'use client';

import { AlertCircle, CheckCircle2, KeyRound, XCircle } from 'lucide-react';
import { formatMarks, formatQuestionTypeLabel } from '../schemas';
import type { ManualGradePayload, QuestionReviewItem } from '../types';
import { ManualGradingForm } from './manual-grading-form';
import { GradingSourceBadge } from './status-badge';

export function AnswerReviewCard({
  question,
  isFinalized,
  isSaving,
  errorMessage,
  onSaveGrade,
}: {
  question: QuestionReviewItem;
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
      className="scroll-mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
              Q{question.orderIndex}
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700">
              {formatQuestionTypeLabel(question.questionType)}
            </span>
            <GradingSourceBadge source={question.source} />
            {needsGrading && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                <span>Awaiting Grade</span>
              </span>
            )}
          </div>
          {/* Plain-text rendering only — never dangerouslySetInnerHTML */}
          <h3 className="text-sm font-semibold text-slate-900">{question.prompt}</h3>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-slate-500 uppercase">Marks</p>
          <p className="text-lg font-semibold text-slate-900">
            {formatMarks(question.awardedMarks)} / {formatMarks(question.maxMarks)}
          </p>
        </div>
      </div>

      {isObjective ? (
        <div className="mt-4 space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Student selection vs. faculty answer key</span>
          </p>
          <ul className="space-y-1.5">
            {question.options.map((opt) => {
              const selected = selectedSet.has(opt.id);
              const tone = opt.isCorrect
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : selected
                  ? 'border-rose-200 bg-rose-50 text-rose-950'
                  : 'border-slate-200 bg-white text-slate-700';

              return (
                <li
                  key={opt.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${tone}`}
                >
                  <span>{opt.text}</span>
                  <span className="flex shrink-0 items-center gap-2 text-xs font-medium">
                    {selected && (
                      <span className="rounded bg-white/80 px-2 py-0.5 text-slate-800 ring-1 ring-slate-200">
                        Student Selected
                      </span>
                    )}
                    {opt.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Correct Key
                      </span>
                    ) : selected ? (
                      <span className="inline-flex items-center gap-1 text-rose-700">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Incorrect
                      </span>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
          {question.studentSelectedOptionIds.length === 0 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Student left this question unanswered (auto-scored as 0).
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-3">
            <p className="text-xs font-semibold text-slate-600 uppercase">Student Response</p>
            <p className="mt-1.5 text-sm whitespace-pre-wrap text-slate-900">
              {question.studentTextAnswer?.trim() || 'No response submitted.'}
            </p>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900 uppercase">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reference Answer Key (Faculty Only)</span>
            </p>
            <p className="mt-1.5 text-sm whitespace-pre-wrap text-emerald-950">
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
        disabled={isFinalized}
        isSaving={isSaving}
        errorMessage={errorMessage}
        onSave={(payload) => onSaveGrade(question.questionId, payload)}
      />
    </article>
  );
}

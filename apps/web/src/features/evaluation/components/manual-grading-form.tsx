'use client';

import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Check, Lock } from 'lucide-react';
import { createManualGradeSchema, type ManualGradeFormValues } from '../schemas';
import type { ManualGradePayload } from '../types';

export function ManualGradingForm({
  questionId,
  maxMarks,
  awardedMarks,
  remarks,
  emphasizePrimary,
  disabled,
  isSaving,
  errorMessage,
  onSave,
}: {
  questionId: string;
  maxMarks: number;
  awardedMarks: number | null;
  remarks: string | null;
  emphasizePrimary: boolean;
  disabled: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (payload: ManualGradePayload) => Promise<void>;
}) {
  const schema = useMemo(() => createManualGradeSchema(maxMarks), [maxMarks]);
  const [justSaved, setJustSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ManualGradeFormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    reValidateMode: 'onChange',
    defaultValues: {
      awardedMarks: awardedMarks ?? (undefined as unknown as number),
      remarks: remarks ?? '',
    },
  });

  useEffect(() => {
    reset({
      awardedMarks: awardedMarks ?? (undefined as unknown as number),
      remarks: remarks ?? '',
    });
  }, [awardedMarks, remarks, reset]);

  useEffect(() => {
    if (isDirty) setJustSaved(false);
  }, [isDirty]);

  const submitHandler = handleSubmit(async (values) => {
    await onSave({
      awardedMarks: values.awardedMarks,
      remarks: values.remarks.trim().length > 0 ? values.remarks.trim() : null,
    });
    setJustSaved(true);
  });

  const marksInputId = `marks-${questionId}`;
  const remarksInputId = `remarks-${questionId}`;

  return (
    <form
      onSubmit={(event) => {
        void submitHandler(event);
      }}
      className="flex flex-col gap-3 border-t border-border-soft pt-4"
      noValidate
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label htmlFor={marksInputId} className="flex flex-col gap-1">
          <span className="text-xs font-bold text-ink-muted">Awarded Marks (0 – {maxMarks})</span>
          <input
            id={marksInputId}
            type="number"
            step="0.25"
            min={0}
            max={maxMarks}
            placeholder="0.00"
            disabled={disabled || isSaving}
            aria-invalid={Boolean(errors.awardedMarks)}
            {...register('awardedMarks', {
              setValueAs: (val: string) => (val === '' || val === null ? Number.NaN : Number(val)),
            })}
            className={`h-10 rounded-2xl border bg-surface-subtle px-3.5 text-sm font-bold text-ink-navy tabular-nums placeholder:text-ink-muted/70 focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-75 ${
              errors.awardedMarks
                ? 'border-coral-alert focus:ring-coral-tint'
                : 'border-border-soft focus:ring-sky-brand'
            }`}
          />
          {errors.awardedMarks && (
            <span role="alert" className="text-xs font-medium text-coral-alert">
              {errors.awardedMarks.message}
            </span>
          )}
        </label>

        <label htmlFor={remarksInputId} className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-xs font-bold text-ink-muted">
            Evaluator Remarks (Plain Text Only)
          </span>
          <textarea
            id={remarksInputId}
            rows={2}
            disabled={disabled || isSaving}
            placeholder="Add concise grading justification or improvement notes..."
            {...register('remarks')}
            className="rounded-2xl border border-border-soft bg-surface-subtle px-3.5 py-2 text-xs text-ink-navy placeholder:text-ink-muted focus:ring-2 focus:ring-sky-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-75"
          />
          {errors.remarks && (
            <span role="alert" className="text-xs font-medium text-coral-alert">
              {errors.remarks.message}
            </span>
          )}
        </label>
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs font-semibold text-coral-alert">
          {errorMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-ink-muted">
          {disabled
            ? 'Finalized evaluation — marks and remarks are locked.'
            : isDirty
              ? 'Unsaved changes — click Save Marks to recompute totals.'
              : 'Totals are recomputed upon saving.'}
        </span>

        {disabled ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-3 py-1.5 text-xs font-bold text-ink-muted">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Locked</span>
          </span>
        ) : (
          <button
            type="submit"
            disabled={isSaving}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              emphasizePrimary
                ? 'bg-gold-brand text-ink-navy hover:bg-gold-brand-hover'
                : 'border border-border-soft bg-surface-subtle text-ink-navy hover:border-sky-brand'
            }`}
          >
            {isSaving ? (
              <span>Saving...</span>
            ) : justSaved && !isDirty ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Marks</span>
            )}
          </button>
        )}
      </div>
    </form>
  );
}

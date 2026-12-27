'use client';

import { useEffect, useMemo } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Check, Lock, Save } from 'lucide-react';
import { createManualGradeSchema, type ManualGradeFormValues } from '../schemas';
import type { ManualGradePayload } from '../types';

export function ManualGradingForm({
  questionId,
  maxMarks,
  awardedMarks,
  remarks,
  disabled,
  isSaving,
  errorMessage,
  onSave,
}: {
  questionId: string;
  maxMarks: number;
  awardedMarks: number | null;
  remarks: string | null;
  disabled: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  onSave: (payload: ManualGradePayload) => Promise<void>;
}) {
  const schema = useMemo(() => createManualGradeSchema(maxMarks), [maxMarks]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitSuccessful },
  } = useForm<ManualGradeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      awardedMarks: awardedMarks ?? 0,
      remarks: remarks ?? '',
    },
  });

  useEffect(() => {
    reset({
      awardedMarks: awardedMarks ?? 0,
      remarks: remarks ?? '',
    });
  }, [awardedMarks, remarks, reset]);

  const submitHandler = handleSubmit(async (values) => {
    await onSave({
      awardedMarks: values.awardedMarks,
      remarks: values.remarks.trim().length > 0 ? values.remarks.trim() : null,
    });
  });

  const marksInputId = `marks-${questionId}`;
  const remarksInputId = `remarks-${questionId}`;

  return (
    <form
      onSubmit={(event) => {
        void submitHandler(event);
      }}
      className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4"
      noValidate
    >
      <div className="grid gap-4 md:grid-cols-[180px_1fr]">
        <div>
          <label htmlFor={marksInputId} className="block text-xs font-medium text-slate-700">
            Awarded Marks (0 – {maxMarks})
          </label>
          <input
            id={marksInputId}
            type="number"
            step="0.25"
            min={0}
            max={maxMarks}
            disabled={disabled || isSaving}
            {...register('awardedMarks', { valueAsNumber: true })}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-slate-500 focus:ring-2 focus:ring-slate-200 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
          />
          {errors.awardedMarks && (
            <p role="alert" className="mt-1 text-xs text-rose-700">
              {errors.awardedMarks.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={remarksInputId} className="block text-xs font-medium text-slate-700">
            Evaluator Remarks (Plain Text Only)
          </label>
          <textarea
            id={remarksInputId}
            rows={2}
            disabled={disabled || isSaving}
            placeholder="Add concise grading justification or improvement notes..."
            {...register('remarks')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-200 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
          />
          {errors.remarks && (
            <p role="alert" className="mt-1 text-xs text-rose-700">
              {errors.remarks.message}
            </p>
          )}
        </div>
      </div>

      {errorMessage && (
        <p role="alert" className="mt-2 text-xs font-medium text-rose-700">
          {errorMessage}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {disabled
            ? 'Finalized evaluation — marks and remarks are locked.'
            : 'Totals are recomputed server-side upon saving.'}
        </p>

        <button
          type="submit"
          disabled={disabled || isSaving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {disabled ? (
            <>
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Locked</span>
            </>
          ) : isSaving ? (
            <span>Saving...</span>
          ) : !isDirty && isSubmitSuccessful ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Saved</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Marks</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

import { z } from 'zod';
import { EVALUATION_STATUSES } from './types';

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(value - Math.round((value + Number.EPSILON) * 100) / 100) < 1e-9;
}

export function createManualGradeSchema(maxMarks: number) {
  return z.object({
    awardedMarks: z
      .number({ message: 'Enter a valid numeric score.' })
      .finite('Score must be a finite number.')
      .min(0, 'Marks cannot be negative.')
      .max(maxMarks, `Marks cannot exceed ${maxMarks}.`)
      .refine(hasAtMostTwoDecimals, 'Use at most 2 decimal places.'),
    remarks: z.string().max(2000, 'Remarks must be 2000 characters or fewer.'),
  });
}

export type ManualGradeFormValues = z.infer<ReturnType<typeof createManualGradeSchema>>;

export const overallFeedbackSchema = z.object({
  overallFeedback: z.string().max(4000, 'Feedback must be 4000 characters or fewer.'),
});

export type OverallFeedbackFormValues = z.infer<typeof overallFeedbackSchema>;

export const queueFilterSchema = z.object({
  status: z.enum(EVALUATION_STATUSES).optional(),
  assessmentId: z.string().max(128).optional(),
  search: z.string().max(120).optional(),
});

export function formatStatusLabel(
  status: 'PENDING' | 'IN_PROGRESS' | 'READY_TO_FINALIZE' | 'FINALIZED',
): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'READY_TO_FINALIZE':
      return 'Ready to Finalize';
    case 'FINALIZED':
      return 'Finalized';
  }
}

export function formatQuestionTypeLabel(
  type: 'SINGLE_CHOICE' | 'MULTI_SELECT' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'LONG_ANSWER',
): string {
  switch (type) {
    case 'SINGLE_CHOICE':
      return 'Single Choice';
    case 'MULTI_SELECT':
      return 'Multi-Select';
    case 'TRUE_FALSE':
      return 'True / False';
    case 'SHORT_ANSWER':
      return 'Short Answer';
    case 'LONG_ANSWER':
      return 'Long Answer';
  }
}

export function formatMarks(value: number | null): string {
  if (value === null) return '—';
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0$/, '');
}

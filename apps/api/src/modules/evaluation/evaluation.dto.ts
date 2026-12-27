import { EVALUATION_STATUSES } from '@sap/types';
import { z } from 'zod';

/**
 * Strict allowlist Zod schemas for Evaluation & Grading endpoints.
 * `.strict()` rejects unexpected/mass-assigned properties such as client-computed
 * `totalScore`, `autoScore`, `passed`, `status`, or `evaluatorId`.
 */

const safeTextMax = (max: number) =>
  z
    .string()
    .max(max, `Must be at most ${max} characters.`)
    .transform((val) => val.trim());

export const submissionQueueQuerySchema = z
  .object({
    status: z.enum(EVALUATION_STATUSES).optional(),
    assessmentId: z.string().min(1).max(128).optional(),
    search: z.string().max(120).optional(),
  })
  .strict();

export type SubmissionQueueQueryDto = z.infer<typeof submissionQueueQuerySchema>;

export const manualGradeRequestSchema = z
  .object({
    awardedMarks: z
      .number()
      .finite('Awarded marks must be a finite number.')
      .min(0, 'Awarded marks cannot be negative.')
      .refine(
        (val) => Math.abs(val - Math.round((val + Number.EPSILON) * 100) / 100) < 1e-9,
        'Awarded marks may have at most 2 decimal places.',
      ),
    remarks: safeTextMax(2000).nullable().optional(),
  })
  .strict();

export type ManualGradeRequestDto = z.infer<typeof manualGradeRequestSchema>;

export const overallFeedbackRequestSchema = z
  .object({
    overallFeedback: safeTextMax(4000).nullable(),
  })
  .strict();

export type OverallFeedbackRequestDto = z.infer<typeof overallFeedbackRequestSchema>;

export const finalizeEvaluationRequestSchema = z
  .object({
    overallFeedback: safeTextMax(4000).nullable().optional(),
  })
  .strict();

export type FinalizeEvaluationRequestDto = z.infer<typeof finalizeEvaluationRequestSchema>;

export const idParamSchema = z
  .string()
  .min(1, 'Identifier is required.')
  .max(128, 'Identifier is too long.')
  .regex(/^[a-zA-Z0-9_-]+$/, 'Identifier contains invalid characters.');

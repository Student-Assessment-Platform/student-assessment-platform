import { describe, expect, it } from 'vitest';
import { createMockEvaluationClient, EvaluationApiError } from './api/evaluation-client';
import {
  createManualGradeSchema,
  formatMarks,
  formatQuestionTypeLabel,
  formatStatusLabel,
  overallFeedbackSchema,
} from './schemas';

describe('Evaluation frontend Zod schemas', () => {
  it('enforces dynamic maxMarks and decimal precision', () => {
    const schema = createManualGradeSchema(7);
    expect(schema.safeParse({ awardedMarks: 0, remarks: '' }).success).toBe(true);
    expect(schema.safeParse({ awardedMarks: 6.75, remarks: 'Good' }).success).toBe(true);
    expect(schema.safeParse({ awardedMarks: 7, remarks: '' }).success).toBe(true);

    expect(schema.safeParse({ awardedMarks: -0.25, remarks: '' }).success).toBe(false);
    expect(schema.safeParse({ awardedMarks: 7.25, remarks: '' }).success).toBe(false);
    expect(schema.safeParse({ awardedMarks: 3.125, remarks: '' }).success).toBe(false);
    expect(schema.safeParse({ awardedMarks: Number.NaN, remarks: '' }).success).toBe(false);
  });

  it('enforces feedback length limit and preserves plain text literally', () => {
    const xssPayload = '<script>alert("xss")</script> Needs more detail.';
    const parsed = overallFeedbackSchema.parse({ overallFeedback: xssPayload });
    expect(parsed.overallFeedback).toBe(xssPayload);
    expect(overallFeedbackSchema.safeParse({ overallFeedback: 'a'.repeat(4001) }).success).toBe(
      false,
    );
  });
});

describe('Evaluation formatting helpers', () => {
  it('formats marks, status labels, and question type labels cleanly', () => {
    expect(formatMarks(null)).toBe('—');
    expect(formatMarks(8)).toBe('8');
    expect(formatMarks(6.5)).toBe('6.5');
    expect(formatMarks(6.25)).toBe('6.25');
    expect(formatStatusLabel('READY_TO_FINALIZE')).toBe('Ready to Finalize');
    expect(formatQuestionTypeLabel('MULTI_SELECT')).toBe('Multi-Select');
  });
});

describe('Mock evaluation client state transitions', () => {
  it('supports dashboard filtering, auto-eval, manual grading, and finalization lock', async () => {
    const client = createMockEvaluationClient();

    const initialDash = await client.getDashboard();
    expect(initialDash.totalSubmissions).toBe(4);
    expect(initialDash.finalizedCount).toBe(1);

    const pendingOnly = await client.listSubmissions({ status: 'PENDING' });
    expect(pendingOnly.length).toBe(1);
    expect(pendingOnly[0]?.attemptId).toBe('att-1002');

    const auto = await client.autoEvaluateAttempt('att-1001');
    expect(auto.autoScore).toBe(8);
    expect(auto.pendingManualCount).toBe(1);

    // Cannot finalize while subjective question is ungraded
    await expect(client.finalizeEvaluation(auto.id)).rejects.toBeInstanceOf(EvaluationApiError);

    const graded = await client.saveManualGrade(auto.id, 'q-os-4', {
      awardedMarks: 6,
      remarks: 'Good answer.',
    });
    expect(graded.totalScore).toBe(14);
    expect(graded.status).toBe('READY_TO_FINALIZE');

    const finalized = await client.finalizeEvaluation(auto.id, 'Overall solid work.');
    expect(finalized.status).toBe('FINALIZED');
    expect(finalized.passed).toBe(true);

    // Locked against subsequent edits
    await expect(
      client.saveManualGrade(auto.id, 'q-os-4', { awardedMarks: 7, remarks: 'Retry' }),
    ).rejects.toMatchObject({ statusCode: 409 });
  });
});

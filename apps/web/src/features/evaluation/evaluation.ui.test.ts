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
  it('enforces dynamic maxMarks, non-negative bounds, finite numbers, and decimal precision', () => {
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

describe('Functional mock evaluation client', () => {
  it('computes accurate dashboard KPIs and per-assessment progress across 4 assessments', async () => {
    const client = createMockEvaluationClient();
    const dash = await client.getDashboard();

    expect(dash.assessments).toHaveLength(4);
    expect(dash.totalSubmissions).toBe(8);
    expect(dash.pendingCount).toBe(2);
    expect(dash.inProgressCount).toBe(1);
    expect(dash.readyToFinalizeCount).toBe(3);
    expect(dash.finalizedCount).toBe(2);
    expect(dash.averageFinalizedPercentage).not.toBeNull();

    const summed =
      dash.pendingCount + dash.inProgressCount + dash.readyToFinalizeCount + dash.finalizedCount;
    expect(summed).toBe(dash.totalSubmissions);
  });

  it('filters submissions by search query, assessment, status tab, and combined filters', async () => {
    const client = createMockEvaluationClient();

    const pendingOnly = await client.listSubmissions({ status: 'PENDING' });
    expect(pendingOnly.map((s) => s.attemptId).sort()).toEqual(['att-1002', 'att-3001']);

    const byStudent = await client.listSubmissions({ search: '24MSC009' });
    expect(byStudent).toHaveLength(1);
    expect(byStudent[0]?.studentDisplayName).toBe('Arjun Kumar');

    const byAssessment = await client.listSubmissions({ assessmentId: 'asmt-cn-lab' });
    expect(byAssessment).toHaveLength(2);

    const combined = await client.listSubmissions({
      assessmentId: 'asmt-cn-lab',
      status: 'READY_TO_FINALIZE',
      search: 'divya',
    });
    expect(combined).toHaveLength(1);
    expect(combined[0]?.attemptId).toBe('att-3002');

    const empty = await client.listSubmissions({ search: 'non-existent-student-xyz' });
    expect(empty).toHaveLength(0);
  });

  it('auto-evaluates objective questions (correct, incorrect, unanswered) and advances status', async () => {
    const client = createMockEvaluationClient();

    // att-1002 has incorrect Q1, incorrect Q2, unanswered Q3, subjective Q4 -> autoScore = 0
    const gradedPending = await client.autoEvaluateAttempt('att-1002');
    expect(gradedPending.autoScore).toBe(0);
    expect(gradedPending.pendingManualCount).toBe(1);
    expect(gradedPending.questions.find((q) => q.questionId === 'q-os-3')?.awardedMarks).toBe(0);

    // att-3001 has correct Q1 (2), correct Q2 (2), subjective Q3 -> autoScore = 4, IN_PROGRESS
    const gradedCn = await client.autoEvaluateAttempt('att-3001');
    expect(gradedCn.autoScore).toBe(4);
    expect(gradedCn.pendingManualCount).toBe(1);
    expect(gradedCn.status).toBe('IN_PROGRESS');
  });

  it('validates manual marks, updates totals, preserves HYBRID overrides, persists feedback, and locks finalized records', async () => {
    const client = createMockEvaluationClient();

    const initial = await client.getEvaluation('eval-mock-1001');
    expect(initial.pendingManualCount).toBe(1);

    // Reject negative, over-max, > 2 decimals, and NaN
    await expect(
      client.saveManualGrade(initial.id, 'q-os-4', { awardedMarks: -1, remarks: null }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      client.saveManualGrade(initial.id, 'q-os-4', { awardedMarks: 7.5, remarks: null }),
    ).rejects.toMatchObject({ statusCode: 400 });
    await expect(
      client.saveManualGrade(initial.id, 'q-os-4', { awardedMarks: 2.125, remarks: null }),
    ).rejects.toMatchObject({ statusCode: 400 });

    // Cannot finalize while subjective question awaits grading
    await expect(client.finalizeEvaluation(initial.id)).rejects.toBeInstanceOf(EvaluationApiError);

    // Manual override of objective Q1 becomes HYBRID and survives re-auto-eval
    const afterOverride = await client.saveManualGrade(initial.id, 'q-os-1', {
      awardedMarks: 1.5,
      remarks: 'Partial override note',
    });
    expect(afterOverride.questions.find((q) => q.questionId === 'q-os-1')?.source).toBe('HYBRID');
    expect(afterOverride.autoScore).toBe(6);
    expect(afterOverride.manualScore).toBe(1.5);
    expect(afterOverride.totalScore).toBe(7.5);

    const afterRerun = await client.autoEvaluateAttempt(initial.attemptId);
    expect(afterRerun.questions.find((q) => q.questionId === 'q-os-1')?.source).toBe('HYBRID');
    expect(afterRerun.questions.find((q) => q.questionId === 'q-os-1')?.awardedMarks).toBe(1.5);

    // Grade subjective Q4 -> READY_TO_FINALIZE
    const graded = await client.saveManualGrade(initial.id, 'q-os-4', {
      awardedMarks: 6,
      remarks: 'Good explanation.',
    });
    expect(graded.autoScore).toBe(6);
    expect(graded.manualScore).toBe(7.5);
    expect(graded.totalScore).toBe(13.5);
    expect(graded.pendingManualCount).toBe(0);
    expect(graded.status).toBe('READY_TO_FINALIZE');

    // Save overall feedback
    const withFeedback = await client.saveOverallFeedback(initial.id, {
      overallFeedback: 'Great overall work on OS concepts.',
    });
    expect(withFeedback.overallFeedback).toBe('Great overall work on OS concepts.');

    // Finalize and lock
    const finalized = await client.finalizeEvaluation(initial.id);
    expect(finalized.status).toBe('FINALIZED');
    expect(finalized.passed).toBe(true);
    expect(finalized.overallFeedback).toBe('Great overall work on OS concepts.');

    // All mutations after finalization fail with 409 Conflict
    await expect(
      client.saveManualGrade(initial.id, 'q-os-4', { awardedMarks: 7, remarks: 'Retry' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    await expect(
      client.saveOverallFeedback(initial.id, { overallFeedback: 'Tampered' }),
    ).rejects.toMatchObject({ statusCode: 409 });
    await expect(client.autoEvaluateAttempt(initial.attemptId)).rejects.toMatchObject({
      statusCode: 409,
    });
    await expect(client.finalizeEvaluation(initial.id)).rejects.toMatchObject({
      statusCode: 409,
    });

    // Reset restores fresh mock session
    client.resetMockSession();
    const restored = await client.getEvaluation('eval-mock-1001');
    expect(restored.status).toBe('IN_PROGRESS');
    expect(restored.pendingManualCount).toBe(1);
    expect(restored.totalScore).toBe(8);
  });
});

import { describe, expect, it } from 'vitest';
import {
  computeEvaluationTotals,
  gradeObjectiveQuestion,
  validateAwardedMarks,
} from './evaluation.scoring.js';
import type { FacultyQuestionContract } from './evaluation.types.js';

const singleChoiceQuestion: FacultyQuestionContract = {
  id: 'q-sc',
  prompt: '2 + 2 = ?',
  questionType: 'SINGLE_CHOICE',
  maxMarks: 2,
  options: [
    { id: 'a', text: '3', isCorrect: false },
    { id: 'b', text: '4', isCorrect: true },
  ],
  referenceAnswer: null,
};

const multiSelectQuestion: FacultyQuestionContract = {
  id: 'q-ms',
  prompt: 'Select prime numbers',
  questionType: 'MULTI_SELECT',
  maxMarks: 4,
  options: [
    { id: 'p2', text: '2', isCorrect: true },
    { id: 'p3', text: '3', isCorrect: true },
    { id: 'p4', text: '4', isCorrect: false },
  ],
  referenceAnswer: null,
};

const subjectiveQuestion: FacultyQuestionContract = {
  id: 'q-subj',
  prompt: 'Explain ACID properties.',
  questionType: 'LONG_ANSWER',
  maxMarks: 10,
  options: [],
  referenceAnswer: 'Atomicity, Consistency, Isolation, Durability.',
};

describe('gradeObjectiveQuestion', () => {
  it('awards full marks for a correct single-choice answer', () => {
    const result = gradeObjectiveQuestion(singleChoiceQuestion, 2, {
      id: 'ans-1',
      questionId: 'q-sc',
      selectedOptionIds: ['b'],
      textAnswer: null,
      answeredAt: '2026-12-20T10:00:00.000Z',
    });
    expect(result).toEqual({
      awardedMarks: 2,
      isCorrect: true,
      requiresManualReview: false,
      source: 'AUTO',
    });
  });

  it('awards 0 marks for an incorrect single-choice answer', () => {
    const result = gradeObjectiveQuestion(singleChoiceQuestion, 2, {
      id: 'ans-1',
      questionId: 'q-sc',
      selectedOptionIds: ['a'],
      textAnswer: null,
      answeredAt: '2026-12-20T10:00:00.000Z',
    });
    expect(result.awardedMarks).toBe(0);
    expect(result.isCorrect).toBe(false);
    expect(result.source).toBe('AUTO');
  });

  it('awards 0 marks for an unanswered objective question', () => {
    const result = gradeObjectiveQuestion(singleChoiceQuestion, 2, undefined);
    expect(result.awardedMarks).toBe(0);
    expect(result.isCorrect).toBe(false);
    expect(result.requiresManualReview).toBe(false);
  });

  it('grades multi-select using exact set matching regardless of order', () => {
    const correct = gradeObjectiveQuestion(multiSelectQuestion, 4, {
      id: 'ans-ms-1',
      questionId: 'q-ms',
      selectedOptionIds: ['p3', 'p2'],
      textAnswer: null,
      answeredAt: '2026-12-20T10:00:00.000Z',
    });
    expect(correct.isCorrect).toBe(true);
    expect(correct.awardedMarks).toBe(4);

    const partial = gradeObjectiveQuestion(multiSelectQuestion, 4, {
      id: 'ans-ms-2',
      questionId: 'q-ms',
      selectedOptionIds: ['p2'],
      textAnswer: null,
      answeredAt: '2026-12-20T10:00:00.000Z',
    });
    expect(partial.isCorrect).toBe(false);
    expect(partial.awardedMarks).toBe(0);
  });

  it('defers subjective questions to manual review', () => {
    const result = gradeObjectiveQuestion(subjectiveQuestion, 10, {
      id: 'ans-subj',
      questionId: 'q-subj',
      selectedOptionIds: [],
      textAnswer: 'Atomicity ensures all-or-nothing execution.',
      answeredAt: '2026-12-20T10:00:00.000Z',
    });
    expect(result).toEqual({
      awardedMarks: null,
      isCorrect: null,
      requiresManualReview: true,
      source: 'MANUAL',
    });
  });

  it('routes objective questions with missing answer key to manual review', () => {
    const broken: FacultyQuestionContract = {
      ...singleChoiceQuestion,
      options: [{ id: 'a', text: 'Option A', isCorrect: false }],
    };
    const result = gradeObjectiveQuestion(broken, 2, {
      id: 'ans-1',
      questionId: 'q-sc',
      selectedOptionIds: ['a'],
      textAnswer: null,
      answeredAt: '2026-12-20T10:00:00.000Z',
    });
    expect(result.requiresManualReview).toBe(true);
    expect(result.awardedMarks).toBeNull();
    expect(result.source).toBe('MANUAL');
  });
});

describe('validateAwardedMarks', () => {
  it('accepts valid integer and 2-decimal marks within bounds', () => {
    expect(validateAwardedMarks(0, 5)).toEqual({ ok: true, value: 0 });
    expect(validateAwardedMarks(5, 5)).toEqual({ ok: true, value: 5 });
    expect(validateAwardedMarks(3.75, 5)).toEqual({ ok: true, value: 3.75 });
  });

  it('rejects negative marks, marks above max, NaN, Infinity, and > 2 decimals', () => {
    expect(validateAwardedMarks(-0.5, 5).ok).toBe(false);
    expect(validateAwardedMarks(5.01, 5).ok).toBe(false);
    expect(validateAwardedMarks(Number.NaN, 5).ok).toBe(false);
    expect(validateAwardedMarks(Number.POSITIVE_INFINITY, 5).ok).toBe(false);
    expect(validateAwardedMarks(2.125, 5).ok).toBe(false);
  });
});

describe('computeEvaluationTotals', () => {
  it('sums auto and manual scores accurately and marks READY_TO_FINALIZE when complete', () => {
    const totals = computeEvaluationTotals(
      [
        { awardedMarks: 2, maxMarks: 2, source: 'AUTO', requiresManualReview: false },
        { awardedMarks: 0.1, maxMarks: 1, source: 'AUTO', requiresManualReview: false },
        { awardedMarks: 6.2, maxMarks: 7, source: 'MANUAL', requiresManualReview: false },
      ],
      4,
      10,
    );
    expect(totals.autoScore).toBe(2.1);
    expect(totals.manualScore).toBe(6.2);
    expect(totals.totalScore).toBe(8.3);
    expect(totals.pendingManualCount).toBe(0);
    expect(totals.readyToFinalize).toBe(true);
    expect(totals.passed).toBe(true);
    expect(totals.status).toBe('READY_TO_FINALIZE');
  });

  it('keeps status IN_PROGRESS when any question awaits manual grading', () => {
    const totals = computeEvaluationTotals(
      [
        { awardedMarks: 2, maxMarks: 2, source: 'AUTO', requiresManualReview: false },
        { awardedMarks: null, maxMarks: 8, source: 'MANUAL', requiresManualReview: true },
      ],
      4,
      10,
    );
    expect(totals.pendingManualCount).toBe(1);
    expect(totals.readyToFinalize).toBe(false);
    expect(totals.status).toBe('IN_PROGRESS');
  });
});

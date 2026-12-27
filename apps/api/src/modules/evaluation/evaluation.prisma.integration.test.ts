import { randomUUID } from 'node:crypto';
import { ConflictException } from '@nestjs/common';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaEvaluationRepository, type PrismaClientLike } from './evaluation.repository.js';
import { computeEvaluationTotals } from './evaluation.scoring.js';

interface TestPrismaClient extends PrismaClientLike {
  $connect(): Promise<void>;
  $disconnect(): Promise<void>;
  evaluation: PrismaClientLike['evaluation'] & {
    deleteMany(args: { where: { attemptId: { in: string[] } } }): Promise<{ count: number }>;
  };
}

const shouldRun = process.env.RUN_DB_TESTS === 'true' && Boolean(process.env.DATABASE_URL);

describe.skipIf(!shouldRun)('PrismaEvaluationRepository (live PostgreSQL)', () => {
  let prisma: TestPrismaClient;
  let repo: PrismaEvaluationRepository;
  const createdAttemptIds: string[] = [];

  beforeAll(async () => {
    const prismaModule = (await import('@prisma/client')) as unknown as {
      PrismaClient: new () => TestPrismaClient;
    };
    prisma = new prismaModule.PrismaClient();
    await prisma.$connect();
    repo = new PrismaEvaluationRepository(prisma);
  });

  afterAll(async () => {
    if (createdAttemptIds.length > 0) {
      await prisma.evaluation.deleteMany({
        where: { attemptId: { in: createdAttemptIds } },
      });
    }
    await prisma.$disconnect();
  });

  it('persists Evaluation + QuestionEvaluation, enforces DB CHECK/UNIQUE constraints, and locks finalization atomically', async () => {
    const attemptId = `test-att-${randomUUID().slice(0, 8)}`;
    createdAttemptIds.push(attemptId);

    const created = await repo.createWithQuestions({
      attemptId,
      assessmentId: 'asmt-os-midterm',
      studentId: 'student-db-1',
      evaluatorId: 'teacher-1',
      status: 'IN_PROGRESS',
      autoScore: 8,
      manualScore: 0,
      totalScore: 8,
      maxTotalMarks: 15,
      passingMarks: 6,
      questionEvaluations: [
        {
          questionId: 'q-os-1',
          studentAnswerId: 'ans-1',
          maxMarks: 8,
          awardedMarks: 8,
          isCorrect: true,
          requiresManualReview: false,
          source: 'AUTO',
          remarks: null,
          gradedBy: 'teacher-1',
          gradedAt: new Date().toISOString(),
        },
        {
          questionId: 'q-os-4',
          studentAnswerId: 'ans-4',
          maxMarks: 7,
          awardedMarks: null,
          isCorrect: null,
          requiresManualReview: true,
          source: 'MANUAL',
          remarks: null,
          gradedBy: null,
          gradedAt: null,
        },
      ],
    });

    expect(created.attemptId).toBe(attemptId);
    expect(created.questionEvaluations).toHaveLength(2);

    // Duplicate attemptId must fail due to UNIQUE constraint on evaluations.attempt_id
    await expect(
      repo.createWithQuestions({
        attemptId,
        assessmentId: 'asmt-os-midterm',
        studentId: 'student-db-1',
        evaluatorId: 'teacher-1',
        status: 'PENDING',
        autoScore: 0,
        manualScore: 0,
        totalScore: 0,
        maxTotalMarks: 15,
        passingMarks: 6,
        questionEvaluations: [],
      }),
    ).rejects.toThrow();

    // Direct DB CHECK constraint rejects awarded_marks > max_marks
    await expect(
      prisma.questionEvaluation.update({
        where: {
          evaluationId_questionId: { evaluationId: created.id, questionId: 'q-os-4' },
        },
        data: { awardedMarks: 99 },
      }),
    ).rejects.toThrow();

    // Transactional manual grading updates question + recomputes totals
    const graded = await repo.updateQuestionGradeTransactionally({
      evaluationId: created.id,
      questionId: 'q-os-4',
      awardedMarks: 5.5,
      remarks: 'Verified in PostgreSQL transaction',
      source: 'MANUAL',
      requiresManualReview: false,
      gradedBy: 'teacher-1',
      gradedAt: new Date().toISOString(),
      recomputeTotals: (items, passingMarks, maxTotalMarks) => {
        const totals = computeEvaluationTotals(items, passingMarks, maxTotalMarks);
        return {
          autoScore: totals.autoScore,
          manualScore: totals.manualScore,
          totalScore: totals.totalScore,
          status: totals.status,
        };
      },
    });
    expect(graded.totalScore).toBe(13.5);
    expect(graded.status).toBe('READY_TO_FINALIZE');

    // Atomic finalization succeeds once
    const finalized = await repo.finalizeTransactionally({
      evaluationId: created.id,
      finalizedBy: 'teacher-1',
      finalizedAt: new Date().toISOString(),
      overallFeedback: 'Great work.',
      autoScore: 8,
      manualScore: 5.5,
      totalScore: 13.5,
      passed: true,
    });
    expect(finalized.status).toBe('FINALIZED');
    expect(finalized.passed).toBe(true);

    // Second finalization and feedback edits are locked out with 409 Conflict
    await expect(
      repo.finalizeTransactionally({
        evaluationId: created.id,
        finalizedBy: 'teacher-1',
        finalizedAt: new Date().toISOString(),
        overallFeedback: 'Overwrite',
        autoScore: 8,
        manualScore: 5.5,
        totalScore: 13.5,
        passed: true,
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    await expect(
      repo.updateOverallFeedback(created.id, 'teacher-1', 'Tampered'),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

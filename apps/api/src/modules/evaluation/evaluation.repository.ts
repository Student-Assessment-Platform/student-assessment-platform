import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { EvaluationRecord, EvaluationStatus, QuestionEvaluationRecord } from '@sap/types';
import {
  PRISMA_CLIENT_PORT,
  type CreateEvaluationInput,
  type EvaluationRepositoryPort,
  type FinalizeEvaluationInput,
  type UpdateQuestionGradeInput,
} from './evaluation.types.js';

/**
 * Minimal typed Prisma surface required by Team H's repository.
 * Allows compiling cleanly against strict TypeScript before `prisma generate`
 * is executed in CI/offline environments (`--ignore-scripts`).
 */
export interface PrismaDecimalLike {
  toString(): string;
}

export interface PrismaQuestionEvaluationRow {
  id: string;
  evaluationId: string;
  questionId: string;
  studentAnswerId: string | null;
  maxMarks: PrismaDecimalLike | number;
  awardedMarks: PrismaDecimalLike | number | null;
  isCorrect: boolean | null;
  requiresManualReview: boolean;
  source: QuestionEvaluationRecord['source'];
  remarks: string | null;
  gradedBy: string | null;
  gradedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PrismaEvaluationRow {
  id: string;
  attemptId: string;
  assessmentId: string;
  studentId: string;
  evaluatorId: string | null;
  status: EvaluationStatus;
  autoScore: PrismaDecimalLike | number;
  manualScore: PrismaDecimalLike | number;
  totalScore: PrismaDecimalLike | number;
  maxTotalMarks: PrismaDecimalLike | number;
  passingMarks: PrismaDecimalLike | number;
  passed: boolean | null;
  overallFeedback: string | null;
  finalizedAt: Date | null;
  finalizedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  questionScores: PrismaQuestionEvaluationRow[];
}

export interface PrismaEvaluationTxClient {
  evaluation: {
    findUnique(args: {
      where: { id?: string; attemptId?: string };
      include: { questionScores: true };
    }): Promise<PrismaEvaluationRow | null>;
    findMany(args: {
      where: { attemptId: { in: string[] } };
      include: { questionScores: true };
    }): Promise<PrismaEvaluationRow[]>;
    create(args: {
      data: Record<string, unknown>;
      include: { questionScores: true };
    }): Promise<PrismaEvaluationRow>;
    update(args: {
      where: { id: string };
      data: Record<string, unknown>;
      include: { questionScores: true };
    }): Promise<PrismaEvaluationRow>;
    updateMany(args: {
      where: Record<string, unknown>;
      data: Record<string, unknown>;
    }): Promise<{ count: number }>;
  };
  questionEvaluation: {
    update(args: {
      where: { evaluationId_questionId: { evaluationId: string; questionId: string } };
      data: Record<string, unknown>;
    }): Promise<PrismaQuestionEvaluationRow>;
    upsert(args: {
      where: { evaluationId_questionId: { evaluationId: string; questionId: string } };
      create: Record<string, unknown>;
      update: Record<string, unknown>;
    }): Promise<PrismaQuestionEvaluationRow>;
  };
}

export interface PrismaClientLike extends PrismaEvaluationTxClient {
  $transaction<T>(fn: (tx: PrismaEvaluationTxClient) => Promise<T>): Promise<T>;
}

function toNumber(value: PrismaDecimalLike | number): number {
  return typeof value === 'number' ? value : Number(value.toString());
}

function mapQuestionRow(row: PrismaQuestionEvaluationRow): QuestionEvaluationRecord {
  return {
    id: row.id,
    evaluationId: row.evaluationId,
    questionId: row.questionId,
    studentAnswerId: row.studentAnswerId,
    maxMarks: toNumber(row.maxMarks),
    awardedMarks: row.awardedMarks === null ? null : toNumber(row.awardedMarks),
    isCorrect: row.isCorrect,
    requiresManualReview: row.requiresManualReview,
    source: row.source,
    remarks: row.remarks,
    gradedBy: row.gradedBy,
    gradedAt: row.gradedAt ? row.gradedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapEvaluationRow(row: PrismaEvaluationRow): EvaluationRecord {
  return {
    id: row.id,
    attemptId: row.attemptId,
    assessmentId: row.assessmentId,
    studentId: row.studentId,
    evaluatorId: row.evaluatorId,
    status: row.status,
    autoScore: toNumber(row.autoScore),
    manualScore: toNumber(row.manualScore),
    totalScore: toNumber(row.totalScore),
    maxTotalMarks: toNumber(row.maxTotalMarks),
    passingMarks: toNumber(row.passingMarks),
    passed: row.passed,
    overallFeedback: row.overallFeedback,
    finalizedAt: row.finalizedAt ? row.finalizedAt.toISOString() : null,
    finalizedBy: row.finalizedBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    questionEvaluations: row.questionScores.map(mapQuestionRow),
  };
}

/**
 * Production PostgreSQL/Prisma repository for Team H (`Evaluation` & `QuestionEvaluation`).
 * Executes multi-step grading updates and finalization strictly inside `$transaction`.
 */
@Injectable()
export class PrismaEvaluationRepository implements EvaluationRepositoryPort {
  constructor(
    @Inject(PRISMA_CLIENT_PORT)
    private readonly prisma: PrismaClientLike,
  ) {}

  async findById(id: string): Promise<EvaluationRecord | null> {
    const row = await this.prisma.evaluation.findUnique({
      where: { id },
      include: { questionScores: true },
    });
    return row ? mapEvaluationRow(row) : null;
  }

  async findByAttemptId(attemptId: string): Promise<EvaluationRecord | null> {
    const row = await this.prisma.evaluation.findUnique({
      where: { attemptId },
      include: { questionScores: true },
    });
    return row ? mapEvaluationRow(row) : null;
  }

  async findByAttemptIds(attemptIds: string[]): Promise<EvaluationRecord[]> {
    if (attemptIds.length === 0) return [];
    const rows = await this.prisma.evaluation.findMany({
      where: { attemptId: { in: attemptIds } },
      include: { questionScores: true },
    });
    return rows.map(mapEvaluationRow);
  }

  async createWithQuestions(input: CreateEvaluationInput): Promise<EvaluationRecord> {
    const created = await this.prisma.$transaction(async (tx) => {
      return tx.evaluation.create({
        data: {
          attemptId: input.attemptId,
          assessmentId: input.assessmentId,
          studentId: input.studentId,
          evaluatorId: input.evaluatorId,
          status: input.status,
          autoScore: input.autoScore,
          manualScore: input.manualScore,
          totalScore: input.totalScore,
          maxTotalMarks: input.maxTotalMarks,
          passingMarks: input.passingMarks,
          questionScores: {
            create: input.questionEvaluations.map((q) => ({
              questionId: q.questionId,
              studentAnswerId: q.studentAnswerId,
              maxMarks: q.maxMarks,
              awardedMarks: q.awardedMarks,
              isCorrect: q.isCorrect,
              requiresManualReview: q.requiresManualReview,
              source: q.source,
              remarks: q.remarks,
              gradedBy: q.gradedBy,
              gradedAt: q.gradedAt ? new Date(q.gradedAt) : null,
            })),
          },
        },
        include: { questionScores: true },
      });
    });
    return mapEvaluationRow(created);
  }

  async replaceUnfinalizedAutoScores(
    evaluationId: string,
    evaluatorId: string,
    autoScore: number,
    manualScore: number,
    totalScore: number,
    status: EvaluationStatus,
    questions: CreateEvaluationInput['questionEvaluations'],
  ): Promise<EvaluationRecord> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.evaluation.findUnique({
        where: { id: evaluationId },
        include: { questionScores: true },
      });
      if (!existing) throw new NotFoundException('Evaluation not found.');
      if (existing.status === 'FINALIZED') {
        throw new ConflictException('Finalized evaluations cannot be modified.');
      }

      for (const q of questions) {
        await tx.questionEvaluation.upsert({
          where: { evaluationId_questionId: { evaluationId, questionId: q.questionId } },
          create: {
            evaluationId,
            questionId: q.questionId,
            studentAnswerId: q.studentAnswerId,
            maxMarks: q.maxMarks,
            awardedMarks: q.awardedMarks,
            isCorrect: q.isCorrect,
            requiresManualReview: q.requiresManualReview,
            source: q.source,
            remarks: q.remarks,
            gradedBy: q.gradedBy,
            gradedAt: q.gradedAt ? new Date(q.gradedAt) : null,
          },
          update: {
            studentAnswerId: q.studentAnswerId,
            maxMarks: q.maxMarks,
            awardedMarks: q.awardedMarks,
            isCorrect: q.isCorrect,
            requiresManualReview: q.requiresManualReview,
            source: q.source,
            remarks: q.remarks,
            gradedBy: q.gradedBy,
            gradedAt: q.gradedAt ? new Date(q.gradedAt) : null,
          },
        });
      }

      return tx.evaluation.update({
        where: { id: evaluationId },
        data: { evaluatorId, autoScore, manualScore, totalScore, status },
        include: { questionScores: true },
      });
    });
    return mapEvaluationRow(updated);
  }

  async updateQuestionGradeTransactionally(
    input: UpdateQuestionGradeInput,
  ): Promise<EvaluationRecord> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.evaluation.findUnique({
        where: { id: input.evaluationId },
        include: { questionScores: true },
      });
      if (!existing) throw new NotFoundException('Evaluation not found.');
      if (existing.status === 'FINALIZED') {
        throw new ConflictException('Finalized evaluations cannot be modified.');
      }

      const target = existing.questionScores.find((q) => q.questionId === input.questionId);
      if (!target) throw new NotFoundException('Question evaluation record not found.');

      await tx.questionEvaluation.update({
        where: {
          evaluationId_questionId: {
            evaluationId: input.evaluationId,
            questionId: input.questionId,
          },
        },
        data: {
          awardedMarks: input.awardedMarks,
          remarks: input.remarks,
          source: input.source,
          requiresManualReview: input.requiresManualReview,
          gradedBy: input.gradedBy,
          gradedAt: new Date(input.gradedAt),
        },
      });

      const refreshed = await tx.evaluation.findUnique({
        where: { id: input.evaluationId },
        include: { questionScores: true },
      });
      if (!refreshed) throw new NotFoundException('Evaluation not found.');

      const totals = input.recomputeTotals(
        refreshed.questionScores.map(mapQuestionRow),
        toNumber(refreshed.passingMarks),
        toNumber(refreshed.maxTotalMarks),
      );

      return tx.evaluation.update({
        where: { id: input.evaluationId },
        data: {
          evaluatorId: input.gradedBy,
          autoScore: totals.autoScore,
          manualScore: totals.manualScore,
          totalScore: totals.totalScore,
          status: totals.status,
        },
        include: { questionScores: true },
      });
    });
    return mapEvaluationRow(updated);
  }

  async updateOverallFeedback(
    evaluationId: string,
    evaluatorId: string,
    overallFeedback: string | null,
  ): Promise<EvaluationRecord> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const lockCheck = await tx.evaluation.updateMany({
        where: { id: evaluationId, status: { not: 'FINALIZED' } },
        data: { evaluatorId, overallFeedback },
      });
      if (lockCheck.count === 0) {
        const exists = await tx.evaluation.findUnique({
          where: { id: evaluationId },
          include: { questionScores: true },
        });
        if (!exists) throw new NotFoundException('Evaluation not found.');
        throw new ConflictException('Finalized evaluations cannot be modified.');
      }
      const row = await tx.evaluation.findUnique({
        where: { id: evaluationId },
        include: { questionScores: true },
      });
      if (!row) throw new NotFoundException('Evaluation not found.');
      return row;
    });
    return mapEvaluationRow(updated);
  }

  async finalizeTransactionally(input: FinalizeEvaluationInput): Promise<EvaluationRecord> {
    const finalized = await this.prisma.$transaction(async (tx) => {
      // Atomic compare-and-swap prevents concurrent double-finalization.
      const locked = await tx.evaluation.updateMany({
        where: { id: input.evaluationId, status: { not: 'FINALIZED' } },
        data: {
          status: 'FINALIZED',
          autoScore: input.autoScore,
          manualScore: input.manualScore,
          totalScore: input.totalScore,
          passed: input.passed,
          overallFeedback: input.overallFeedback,
          finalizedAt: new Date(input.finalizedAt),
          finalizedBy: input.finalizedBy,
          evaluatorId: input.finalizedBy,
        },
      });
      if (locked.count === 0) {
        const exists = await tx.evaluation.findUnique({
          where: { id: input.evaluationId },
          include: { questionScores: true },
        });
        if (!exists) throw new NotFoundException('Evaluation not found.');
        throw new ConflictException('Evaluation is already finalized.');
      }
      const row = await tx.evaluation.findUnique({
        where: { id: input.evaluationId },
        include: { questionScores: true },
      });
      if (!row) throw new NotFoundException('Evaluation not found.');
      return row;
    });
    return mapEvaluationRow(finalized);
  }
}

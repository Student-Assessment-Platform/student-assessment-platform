import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { EvaluationRecord, EvaluationStatus, QuestionEvaluationRecord } from '@sap/types';
import type {
  AssessmentEvaluationContract,
  AssessmentEvaluationPort,
  AuthenticatedActor,
  CreateEvaluationInput,
  EvaluationRepositoryPort,
  ExaminationEvaluationPort,
  FacultyQuestionContract,
  FinalizeEvaluationInput,
  QuestionBankEvaluationPort,
  SubmittedAttemptContract,
  UpdateQuestionGradeInput,
} from './evaluation.types.js';

/**
 * CLEARLY DOCUMENTED TEMPORARY MOCK ADAPTERS
 *
 * These adapters represent upstream modules that are NOT implemented yet in Phase 1:
 * - Team D (Question Bank): faculty answer-key read port
 * - Team E (Assessments): configuration & teacher ownership port
 * - Team G (Student Examination): immutable submitted attempt port
 *
 * Replace these bindings in `EvaluationModule` once Teams D, E, and G merge
 * their finalized services and Prisma models.
 */

const MOCK_QUESTIONS: FacultyQuestionContract[] = [
  {
    id: 'q-os-1',
    prompt: 'Which scheduling algorithm can cause starvation for low-priority processes?',
    questionType: 'SINGLE_CHOICE',
    maxMarks: 2,
    options: [
      { id: 'opt-os-1a', text: 'Round Robin', isCorrect: false },
      { id: 'opt-os-1b', text: 'Priority Scheduling (non-aging)', isCorrect: true },
      { id: 'opt-os-1c', text: 'First-Come, First-Served', isCorrect: false },
      { id: 'opt-os-1d', text: 'Shortest Remaining Time with aging', isCorrect: false },
    ],
    referenceAnswer: null,
  },
  {
    id: 'q-os-2',
    prompt: 'Which conditions are necessary for deadlock (Coffman conditions)?',
    questionType: 'MULTI_SELECT',
    maxMarks: 4,
    options: [
      { id: 'opt-os-2a', text: 'Mutual exclusion', isCorrect: true },
      { id: 'opt-os-2b', text: 'Hold and wait', isCorrect: true },
      { id: 'opt-os-2c', text: 'Preemption allowed', isCorrect: false },
      { id: 'opt-os-2d', text: 'Circular wait', isCorrect: true },
    ],
    referenceAnswer: null,
  },
  {
    id: 'q-os-3',
    prompt: 'A binary semaphore can only take the values 0 and 1.',
    questionType: 'TRUE_FALSE',
    maxMarks: 2,
    options: [
      { id: 'opt-os-3t', text: 'True', isCorrect: true },
      { id: 'opt-os-3f', text: 'False', isCorrect: false },
    ],
    referenceAnswer: null,
  },
  {
    id: 'q-os-4',
    prompt:
      'Explain how paging eliminates external fragmentation while introducing internal fragmentation.',
    questionType: 'LONG_ANSWER',
    maxMarks: 7,
    options: [],
    referenceAnswer:
      'Fixed-size frames allow non-contiguous allocation (eliminating external fragmentation), while the final frame allocated to a process may contain unused trailing bytes (internal fragmentation).',
  },
  {
    id: 'q-db-1',
    prompt: 'Which normal form eliminates transitive dependencies of non-key attributes?',
    questionType: 'SINGLE_CHOICE',
    maxMarks: 2,
    options: [
      { id: 'opt-db-1a', text: '1NF', isCorrect: false },
      { id: 'opt-db-1b', text: '2NF', isCorrect: false },
      { id: 'opt-db-1c', text: '3NF', isCorrect: true },
      { id: 'opt-db-1d', text: 'Unnormalized', isCorrect: false },
    ],
    referenceAnswer: null,
  },
  {
    id: 'q-db-2',
    prompt: 'Briefly differentiate between optimistic and pessimistic concurrency control.',
    questionType: 'SHORT_ANSWER',
    maxMarks: 8,
    options: [],
    referenceAnswer:
      'Pessimistic locking acquires locks before reading/writing to prevent conflicts; optimistic control executes without locks and validates conflicts at commit time.',
  },
];

const MOCK_ASSESSMENTS: AssessmentEvaluationContract[] = [
  {
    id: 'asmt-os-midterm',
    title: 'Operating Systems Midterm',
    ownerTeacherIds: ['teacher-1'],
    totalMarks: 15,
    passingMarks: 6,
    questions: [
      { questionId: 'q-os-1', orderIndex: 1, maxMarksOverride: null },
      { questionId: 'q-os-2', orderIndex: 2, maxMarksOverride: null },
      { questionId: 'q-os-3', orderIndex: 3, maxMarksOverride: null },
      { questionId: 'q-os-4', orderIndex: 4, maxMarksOverride: null },
    ],
  },
  {
    id: 'asmt-dbms-quiz',
    title: 'DBMS Normalization & Concurrency',
    ownerTeacherIds: ['teacher-2'],
    totalMarks: 10,
    passingMarks: 4,
    questions: [
      { questionId: 'q-db-1', orderIndex: 1, maxMarksOverride: null },
      { questionId: 'q-db-2', orderIndex: 2, maxMarksOverride: null },
    ],
  },
];

const MOCK_ATTEMPTS: SubmittedAttemptContract[] = [
  {
    id: 'att-1001',
    assessmentId: 'asmt-os-midterm',
    studentId: 'student-101',
    studentDisplayName: 'Ananya Krishnan',
    studentIdentifier: '24MSC001',
    status: 'SUBMITTED',
    submittedAt: '2026-12-20T10:12:00.000Z',
    answers: [
      {
        id: 'ans-1001-1',
        questionId: 'q-os-1',
        selectedOptionIds: ['opt-os-1b'],
        textAnswer: null,
        answeredAt: '2026-12-20T10:02:00.000Z',
      },
      {
        id: 'ans-1001-2',
        questionId: 'q-os-2',
        selectedOptionIds: ['opt-os-2a', 'opt-os-2b', 'opt-os-2d'],
        textAnswer: null,
        answeredAt: '2026-12-20T10:04:00.000Z',
      },
      {
        id: 'ans-1001-3',
        questionId: 'q-os-3',
        selectedOptionIds: ['opt-os-3t'],
        textAnswer: null,
        answeredAt: '2026-12-20T10:05:00.000Z',
      },
      {
        id: 'ans-1001-4',
        questionId: 'q-os-4',
        selectedOptionIds: [],
        textAnswer:
          'Paging splits memory into fixed frames and logical memory into pages, so frames do not need to be contiguous and external fragmentation is removed. However, the last page may leave unused space inside a frame.',
        answeredAt: '2026-12-20T10:10:00.000Z',
      },
    ],
  },
  {
    id: 'att-1002',
    assessmentId: 'asmt-os-midterm',
    studentId: 'student-102',
    studentDisplayName: 'Karthik Raj',
    studentIdentifier: '24MSC002',
    status: 'SUBMITTED',
    submittedAt: '2026-12-20T10:15:00.000Z',
    answers: [
      {
        id: 'ans-1002-1',
        questionId: 'q-os-1',
        selectedOptionIds: ['opt-os-1a'],
        textAnswer: null,
        answeredAt: '2026-12-20T10:03:00.000Z',
      },
      {
        id: 'ans-1002-2',
        questionId: 'q-os-2',
        selectedOptionIds: ['opt-os-2a', 'opt-os-2c'],
        textAnswer: null,
        answeredAt: '2026-12-20T10:06:00.000Z',
      },
      {
        id: 'ans-1002-4',
        questionId: 'q-os-4',
        selectedOptionIds: [],
        textAnswer:
          'Paging maps virtual pages to physical frames of equal size, avoiding gaps between allocations.',
        answeredAt: '2026-12-20T10:13:00.000Z',
      },
    ],
  },
  {
    id: 'att-2001',
    assessmentId: 'asmt-dbms-quiz',
    studentId: 'student-103',
    studentDisplayName: 'Meera Nair',
    studentIdentifier: '24MSC003',
    status: 'SUBMITTED',
    submittedAt: '2026-12-21T09:40:00.000Z',
    answers: [
      {
        id: 'ans-2001-1',
        questionId: 'q-db-1',
        selectedOptionIds: ['opt-db-1c'],
        textAnswer: null,
        answeredAt: '2026-12-21T09:30:00.000Z',
      },
      {
        id: 'ans-2001-2',
        questionId: 'q-db-2',
        selectedOptionIds: [],
        textAnswer:
          'Pessimistic locking locks rows early; optimistic concurrency validates version checks before commit.',
        answeredAt: '2026-12-21T09:38:00.000Z',
      },
    ],
  },
];

@Injectable()
export class MockQuestionBankAdapter implements QuestionBankEvaluationPort {
  private readonly questions = new Map(MOCK_QUESTIONS.map((q) => [q.id, q]));

  async getQuestionsForEvaluation(
    questionIds: string[],
  ): Promise<Map<string, FacultyQuestionContract>> {
    const result = new Map<string, FacultyQuestionContract>();
    for (const id of questionIds) {
      const q = this.questions.get(id);
      if (q) result.set(id, structuredClone(q));
    }
    return result;
  }
}

@Injectable()
export class MockAssessmentAdapter implements AssessmentEvaluationPort {
  private readonly assessments = MOCK_ASSESSMENTS;

  async getAssessmentById(assessmentId: string): Promise<AssessmentEvaluationContract | null> {
    const found = this.assessments.find((a) => a.id === assessmentId);
    return found ? structuredClone(found) : null;
  }

  async listAccessibleAssessments(
    actor: AuthenticatedActor,
  ): Promise<AssessmentEvaluationContract[]> {
    if (actor.roles.includes('ADMIN')) {
      return structuredClone(this.assessments);
    }
    if (actor.roles.includes('TEACHER')) {
      return structuredClone(this.assessments.filter((a) => a.ownerTeacherIds.includes(actor.sub)));
    }
    return [];
  }
}

@Injectable()
export class MockExaminationAdapter implements ExaminationEvaluationPort {
  private readonly attempts = MOCK_ATTEMPTS;

  async getAttemptById(attemptId: string): Promise<SubmittedAttemptContract | null> {
    const found = this.attempts.find((a) => a.id === attemptId);
    return found ? structuredClone(found) : null;
  }

  async listSubmittedAttempts(assessmentIds: string[]): Promise<SubmittedAttemptContract[]> {
    const allowed = new Set(assessmentIds);
    return structuredClone(
      this.attempts.filter((a) => allowed.has(a.assessmentId) && a.status === 'SUBMITTED'),
    );
  }
}

/**
 * In-memory EvaluationRepository implementation for unit/integration tests
 * and local development when PostgreSQL is not started.
 * Mirrors the exact locking and transactional semantics of PrismaEvaluationRepository.
 */
@Injectable()
export class InMemoryEvaluationRepository implements EvaluationRepositoryPort {
  private readonly store = new Map<string, EvaluationRecord>();
  private readonly attemptIndex = new Map<string, string>();

  async findById(id: string): Promise<EvaluationRecord | null> {
    const rec = this.store.get(id);
    return rec ? structuredClone(rec) : null;
  }

  async findByAttemptId(attemptId: string): Promise<EvaluationRecord | null> {
    const id = this.attemptIndex.get(attemptId);
    if (!id) return null;
    return this.findById(id);
  }

  async findByAttemptIds(attemptIds: string[]): Promise<EvaluationRecord[]> {
    const results: EvaluationRecord[] = [];
    for (const attemptId of attemptIds) {
      const rec = await this.findByAttemptId(attemptId);
      if (rec) results.push(rec);
    }
    return results;
  }

  async createWithQuestions(input: CreateEvaluationInput): Promise<EvaluationRecord> {
    if (this.attemptIndex.has(input.attemptId)) {
      throw new ConflictException('An evaluation already exists for this attempt.');
    }
    const now = new Date().toISOString();
    const id = `eval-${randomUUID().slice(0, 8)}`;
    const questionEvaluations: QuestionEvaluationRecord[] = input.questionEvaluations.map((q) => ({
      id: `qeval-${randomUUID().slice(0, 8)}`,
      evaluationId: id,
      questionId: q.questionId,
      studentAnswerId: q.studentAnswerId,
      maxMarks: q.maxMarks,
      awardedMarks: q.awardedMarks,
      isCorrect: q.isCorrect,
      requiresManualReview: q.requiresManualReview,
      source: q.source,
      remarks: q.remarks,
      gradedBy: q.gradedBy,
      gradedAt: q.gradedAt,
      createdAt: now,
      updatedAt: now,
    }));

    const record: EvaluationRecord = {
      id,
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
      passed: null,
      overallFeedback: null,
      finalizedAt: null,
      finalizedBy: null,
      createdAt: now,
      updatedAt: now,
      questionEvaluations,
    };

    this.store.set(id, record);
    this.attemptIndex.set(input.attemptId, id);
    return structuredClone(record);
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
    const existing = this.store.get(evaluationId);
    if (!existing) throw new NotFoundException('Evaluation not found.');
    if (existing.status === 'FINALIZED') {
      throw new ConflictException('Finalized evaluations cannot be modified.');
    }

    const now = new Date().toISOString();
    const existingByQuestion = new Map(existing.questionEvaluations.map((q) => [q.questionId, q]));
    existing.questionEvaluations = questions.map((q) => {
      const prev = existingByQuestion.get(q.questionId);
      return {
        id: prev?.id ?? `qeval-${randomUUID().slice(0, 8)}`,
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
        gradedAt: q.gradedAt,
        createdAt: prev?.createdAt ?? now,
        updatedAt: now,
      };
    });
    existing.evaluatorId = evaluatorId;
    existing.autoScore = autoScore;
    existing.manualScore = manualScore;
    existing.totalScore = totalScore;
    existing.status = status;
    existing.updatedAt = now;
    return structuredClone(existing);
  }

  async updateQuestionGradeTransactionally(
    input: UpdateQuestionGradeInput,
  ): Promise<EvaluationRecord> {
    const existing = this.store.get(input.evaluationId);
    if (!existing) throw new NotFoundException('Evaluation not found.');
    if (existing.status === 'FINALIZED') {
      throw new ConflictException('Finalized evaluations cannot be modified.');
    }

    const target = existing.questionEvaluations.find((q) => q.questionId === input.questionId);
    if (!target) throw new NotFoundException('Question evaluation record not found.');

    const now = new Date().toISOString();
    target.awardedMarks = input.awardedMarks;
    target.remarks = input.remarks;
    target.source = input.source;
    target.requiresManualReview = input.requiresManualReview;
    target.gradedBy = input.gradedBy;
    target.gradedAt = input.gradedAt;
    target.updatedAt = now;

    const totals = input.recomputeTotals(
      existing.questionEvaluations,
      existing.passingMarks,
      existing.maxTotalMarks,
    );
    existing.evaluatorId = input.gradedBy;
    existing.autoScore = totals.autoScore;
    existing.manualScore = totals.manualScore;
    existing.totalScore = totals.totalScore;
    existing.status = totals.status;
    existing.updatedAt = now;
    return structuredClone(existing);
  }

  async updateOverallFeedback(
    evaluationId: string,
    evaluatorId: string,
    overallFeedback: string | null,
  ): Promise<EvaluationRecord> {
    const existing = this.store.get(evaluationId);
    if (!existing) throw new NotFoundException('Evaluation not found.');
    if (existing.status === 'FINALIZED') {
      throw new ConflictException('Finalized evaluations cannot be modified.');
    }
    existing.evaluatorId = evaluatorId;
    existing.overallFeedback = overallFeedback;
    existing.updatedAt = new Date().toISOString();
    return structuredClone(existing);
  }

  async finalizeTransactionally(input: FinalizeEvaluationInput): Promise<EvaluationRecord> {
    const existing = this.store.get(input.evaluationId);
    if (!existing) throw new NotFoundException('Evaluation not found.');
    if (existing.status === 'FINALIZED') {
      throw new ConflictException('Evaluation is already finalized.');
    }
    existing.status = 'FINALIZED';
    existing.autoScore = input.autoScore;
    existing.manualScore = input.manualScore;
    existing.totalScore = input.totalScore;
    existing.passed = input.passed;
    existing.overallFeedback = input.overallFeedback;
    existing.finalizedAt = input.finalizedAt;
    existing.finalizedBy = input.finalizedBy;
    existing.evaluatorId = input.finalizedBy;
    existing.updatedAt = new Date().toISOString();
    return structuredClone(existing);
  }
}

import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  InMemoryEvaluationRepository,
  MockAssessmentAdapter,
  MockExaminationAdapter,
  MockQuestionBankAdapter,
} from './evaluation.adapters.js';
import { EvaluationService } from './evaluation.service.js';
import type { AuthenticatedActor, ExaminationEvaluationPort } from './evaluation.types.js';

const teacher1: AuthenticatedActor = { sub: 'teacher-1', roles: ['TEACHER'] };
const teacher2: AuthenticatedActor = { sub: 'teacher-2', roles: ['TEACHER'] };
const admin: AuthenticatedActor = { sub: 'admin-1', roles: ['ADMIN'] };
const student: AuthenticatedActor = { sub: 'student-101', roles: ['STUDENT'] };

describe('EvaluationService', () => {
  let service: EvaluationService;
  let repo: InMemoryEvaluationRepository;

  beforeEach(() => {
    repo = new InMemoryEvaluationRepository();
    service = new EvaluationService(
      repo,
      new MockQuestionBankAdapter(),
      new MockAssessmentAdapter(),
      new MockExaminationAdapter(),
    );
  });

  it('blocks STUDENT users from all evaluation operations', async () => {
    await expect(service.getDashboardSummary(student)).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.listSubmissions(student, {})).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.autoEvaluateAttempt(student, 'att-1001')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('enforces teacher assessment ownership boundaries (blocks cross-teacher access)', async () => {
    // teacher-2 does NOT own asmt-os-midterm (att-1001)
    await expect(service.autoEvaluateAttempt(teacher2, 'att-1001')).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    const queueT1 = await service.listSubmissions(teacher1, {});
    expect(queueT1.every((item) => item.assessmentId === 'asmt-os-midterm')).toBe(true);

    const queueT2 = await service.listSubmissions(teacher2, {});
    expect(queueT2.every((item) => item.assessmentId === 'asmt-dbms-quiz')).toBe(true);

    // ADMIN sees all accessible assessments
    const queueAdmin = await service.listSubmissions(admin, {});
    expect(queueAdmin.length).toBe(3);
  });

  it('rejects evaluation of an unsubmitted attempt', async () => {
    const customExamPort: ExaminationEvaluationPort = {
      async getAttemptById() {
        return {
          id: 'att-open',
          assessmentId: 'asmt-os-midterm',
          studentId: 'student-199',
          studentDisplayName: 'Open Attempt Student',
          studentIdentifier: '24MSC099',
          status: 'IN_PROGRESS',
          submittedAt: null,
          answers: [],
        };
      },
      async listSubmittedAttempts() {
        return [];
      },
    };
    const svc = new EvaluationService(
      repo,
      new MockQuestionBankAdapter(),
      new MockAssessmentAdapter(),
      customExamPort,
    );

    await expect(svc.autoEvaluateAttempt(teacher1, 'att-open')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('runs end-to-end auto-eval, manual grading, feedback, transactional finalization, and locks edits', async () => {
    // 1. Auto-evaluate att-1001 (3 objective correct = 8/8, 1 subjective pending)
    const afterAuto = await service.autoEvaluateAttempt(teacher1, 'att-1001');
    expect(afterAuto.autoScore).toBe(8);
    expect(afterAuto.manualScore).toBe(0);
    expect(afterAuto.totalScore).toBe(8);
    expect(afterAuto.pendingManualCount).toBe(1);
    expect(afterAuto.status).toBe('IN_PROGRESS');

    // 2. Finalizing before grading all questions must fail
    await expect(service.finalizeEvaluation(teacher1, afterAuto.id, {})).rejects.toBeInstanceOf(
      ConflictException,
    );

    // 3. Team I finalized-only contract rejects unfinalized evaluations
    await expect(
      service.getFinalizedEvaluationForResults(teacher1, afterAuto.id),
    ).rejects.toBeInstanceOf(ConflictException);

    // 4. Out-of-bounds manual grade must fail
    await expect(
      service.saveManualGrade(teacher1, afterAuto.id, 'q-os-4', {
        awardedMarks: 7.5,
        remarks: 'Too high',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    await expect(
      service.saveManualGrade(teacher1, afterAuto.id, 'q-os-4', {
        awardedMarks: -1,
        remarks: 'Negative',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    // 5. Valid manual grade recomputes totals server-side and advances status
    const afterManual = await service.saveManualGrade(teacher1, afterAuto.id, 'q-os-4', {
      awardedMarks: 5.5,
      remarks: 'Clear explanation of external vs internal fragmentation.',
    });
    expect(afterManual.autoScore).toBe(8);
    expect(afterManual.manualScore).toBe(5.5);
    expect(afterManual.totalScore).toBe(13.5);
    expect(afterManual.pendingManualCount).toBe(0);
    expect(afterManual.status).toBe('READY_TO_FINALIZE');

    // 6. Save overall feedback (plain text)
    const afterFeedback = await service.saveOverallFeedback(teacher1, afterAuto.id, {
      overallFeedback: 'Strong understanding of OS memory management.',
    });
    expect(afterFeedback.overallFeedback).toBe('Strong understanding of OS memory management.');

    // 7. Finalize transactionally
    const finalized = await service.finalizeEvaluation(teacher1, afterAuto.id, {});
    expect(finalized.status).toBe('FINALIZED');
    expect(finalized.totalScore).toBe(13.5);
    expect(finalized.passed).toBe(true);
    expect(finalized.finalizedBy).toBe('teacher-1');

    // 8. Authoritative Team I read contract now succeeds
    const forResults = await service.getFinalizedEvaluationForResults(teacher1, afterAuto.id);
    expect(forResults.totalScore).toBe(13.5);
    expect(forResults.evaluationId).toBe(afterAuto.id);

    // 9. Post-finalization lock blocks every mutation
    await expect(
      service.saveManualGrade(teacher1, afterAuto.id, 'q-os-4', {
        awardedMarks: 7,
        remarks: 'Attempted post-finalize edit',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(
      service.saveOverallFeedback(teacher1, afterAuto.id, {
        overallFeedback: 'Tampered feedback',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(service.autoEvaluateAttempt(teacher1, 'att-1001')).rejects.toBeInstanceOf(
      ConflictException,
    );
    await expect(service.finalizeEvaluation(teacher1, afterAuto.id, {})).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('tracks manual overrides of objective questions as HYBRID and preserves manual scores on re-eval', async () => {
    const auto = await service.autoEvaluateAttempt(teacher1, 'att-1002');
    // att-1002 has wrong q-os-1, wrong q-os-2, unanswered q-os-3 => 0 autoScore
    expect(auto.autoScore).toBe(0);

    const overridden = await service.saveManualGrade(teacher1, auto.id, 'q-os-1', {
      awardedMarks: 1,
      remarks: 'Partial credit approved by department policy.',
    });
    const q1 = overridden.questions.find((q) => q.questionId === 'q-os-1');
    expect(q1?.source).toBe('HYBRID');
    expect(overridden.manualScore).toBe(1);
    expect(overridden.autoScore).toBe(0);

    const reEvaluated = await service.autoEvaluateAttempt(teacher1, 'att-1002');
    const q1After = reEvaluated.questions.find((q) => q.questionId === 'q-os-1');
    expect(q1After?.source).toBe('HYBRID');
    expect(q1After?.awardedMarks).toBe(1);
  });
});

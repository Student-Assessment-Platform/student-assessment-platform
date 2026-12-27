import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  EvaluationDashboardSummaryDto,
  EvaluationRecord,
  EvaluationReviewDto,
  FinalizedEvaluationDto,
  QuestionReviewItem,
  SubmissionQueueItemDto,
} from '@sap/types';
import type {
  FinalizeEvaluationRequestDto,
  ManualGradeRequestDto,
  OverallFeedbackRequestDto,
  SubmissionQueueQueryDto,
} from './evaluation.dto.js';
import {
  computeEvaluationTotals,
  gradeObjectiveQuestion,
  isObjectiveQuestionType,
  roundScore,
  validateAwardedMarks,
} from './evaluation.scoring.js';
import {
  ASSESSMENT_PORT,
  EVALUATION_REPOSITORY,
  EXAMINATION_PORT,
  QUESTION_BANK_PORT,
  type AssessmentEvaluationContract,
  type AssessmentEvaluationPort,
  type AuthenticatedActor,
  type EvaluationRepositoryPort,
  type ExaminationEvaluationPort,
  type QuestionBankEvaluationPort,
  type SubmittedAttemptContract,
} from './evaluation.types.js';

@Injectable()
export class EvaluationService {
  constructor(
    @Inject(EVALUATION_REPOSITORY)
    private readonly evaluationRepo: EvaluationRepositoryPort,
    @Inject(QUESTION_BANK_PORT)
    private readonly questionBank: QuestionBankEvaluationPort,
    @Inject(ASSESSMENT_PORT)
    private readonly assessments: AssessmentEvaluationPort,
    @Inject(EXAMINATION_PORT)
    private readonly examinations: ExaminationEvaluationPort,
  ) {}

  private assertEvaluatorRole(actor: AuthenticatedActor): void {
    const allowed = actor.roles.includes('ADMIN') || actor.roles.includes('TEACHER');
    if (!allowed) {
      throw new ForbiddenException('Students cannot access evaluation or grading resources.');
    }
  }

  private assertCanAccessAssessment(
    actor: AuthenticatedActor,
    assessment: AssessmentEvaluationContract,
  ): void {
    this.assertEvaluatorRole(actor);
    if (actor.roles.includes('ADMIN')) return;
    if (!assessment.ownerTeacherIds.includes(actor.sub)) {
      throw new ForbiddenException('You are not authorized to evaluate this assessment.');
    }
  }

  private resolveQuestionMaxMarks(
    assessment: AssessmentEvaluationContract,
    questionId: string,
    defaultMaxMarks: number,
  ): number {
    const entry = assessment.questions.find((q) => q.questionId === questionId);
    return entry?.maxMarksOverride ?? defaultMaxMarks;
  }

  async getDashboardSummary(actor: AuthenticatedActor): Promise<EvaluationDashboardSummaryDto> {
    this.assertEvaluatorRole(actor);

    const accessibleAssessments = await this.assessments.listAccessibleAssessments(actor);
    const assessmentIds = accessibleAssessments.map((a) => a.id);
    const attempts = await this.examinations.listSubmittedAttempts(assessmentIds);
    const evaluations = await this.evaluationRepo.findByAttemptIds(attempts.map((a) => a.id));
    const evalByAttempt = new Map(evaluations.map((e) => [e.attemptId, e]));

    let pendingCount = 0;
    let inProgressCount = 0;
    let readyToFinalizeCount = 0;
    let finalizedCount = 0;
    let finalizedPercentageSum = 0;
    let finalizedPercentageCount = 0;

    const perAssessment = new Map(
      accessibleAssessments.map((a) => [
        a.id,
        {
          assessmentId: a.id,
          assessmentTitle: a.title,
          totalSubmissions: 0,
          pendingCount: 0,
          inProgressCount: 0,
          readyToFinalizeCount: 0,
          finalizedCount: 0,
        },
      ]),
    );

    for (const attempt of attempts) {
      const bucket = perAssessment.get(attempt.assessmentId);
      const evaluation = evalByAttempt.get(attempt.id);
      const status = evaluation?.status ?? 'PENDING';

      if (bucket) bucket.totalSubmissions += 1;
      if (status === 'PENDING') {
        pendingCount += 1;
        if (bucket) bucket.pendingCount += 1;
      } else if (status === 'IN_PROGRESS') {
        inProgressCount += 1;
        if (bucket) bucket.inProgressCount += 1;
      } else if (status === 'READY_TO_FINALIZE') {
        readyToFinalizeCount += 1;
        if (bucket) bucket.readyToFinalizeCount += 1;
      } else if (status === 'FINALIZED') {
        finalizedCount += 1;
        if (bucket) bucket.finalizedCount += 1;
        if (evaluation && evaluation.maxTotalMarks > 0) {
          finalizedPercentageSum += (evaluation.totalScore / evaluation.maxTotalMarks) * 100;
          finalizedPercentageCount += 1;
        }
      }
    }

    return {
      totalSubmissions: attempts.length,
      pendingCount,
      inProgressCount,
      readyToFinalizeCount,
      finalizedCount,
      averageFinalizedPercentage:
        finalizedPercentageCount > 0
          ? roundScore(finalizedPercentageSum / finalizedPercentageCount)
          : null,
      assessments: Array.from(perAssessment.values()),
    };
  }

  async listSubmissions(
    actor: AuthenticatedActor,
    query: SubmissionQueueQueryDto,
  ): Promise<SubmissionQueueItemDto[]> {
    this.assertEvaluatorRole(actor);

    const accessibleAssessments = await this.assessments.listAccessibleAssessments(actor);
    const assessmentMap = new Map(accessibleAssessments.map((a) => [a.id, a]));

    if (query.assessmentId && !assessmentMap.has(query.assessmentId)) {
      const exists = await this.assessments.getAssessmentById(query.assessmentId);
      if (!exists) throw new NotFoundException('Assessment not found.');
      throw new ForbiddenException('You are not authorized to view this assessment queue.');
    }

    const scopedIds = query.assessmentId ? [query.assessmentId] : Array.from(assessmentMap.keys());
    const attempts = await this.examinations.listSubmittedAttempts(scopedIds);
    const evaluations = await this.evaluationRepo.findByAttemptIds(attempts.map((a) => a.id));
    const evalByAttempt = new Map(evaluations.map((e) => [e.attemptId, e]));
    const searchLower = query.search?.trim().toLowerCase() ?? '';

    const items: SubmissionQueueItemDto[] = [];
    for (const attempt of attempts) {
      const assessment = assessmentMap.get(attempt.assessmentId);
      if (!assessment) continue;

      const evaluation = evalByAttempt.get(attempt.id);
      const status = evaluation?.status ?? 'PENDING';
      if (query.status && status !== query.status) continue;

      if (searchLower.length > 0) {
        const haystack =
          `${attempt.studentDisplayName} ${attempt.studentIdentifier} ${assessment.title} ${attempt.id}`.toLowerCase();
        if (!haystack.includes(searchLower)) continue;
      }

      const pendingManualCount = evaluation
        ? evaluation.questionEvaluations.filter((q) => q.awardedMarks === null).length
        : assessment.questions.length;

      items.push({
        evaluationId: evaluation?.id ?? null,
        attemptId: attempt.id,
        assessmentId: assessment.id,
        assessmentTitle: assessment.title,
        studentId: attempt.studentId,
        studentDisplayName: attempt.studentDisplayName,
        studentIdentifier: attempt.studentIdentifier,
        submittedAt: attempt.submittedAt ?? '',
        status,
        totalScore: evaluation ? evaluation.totalScore : null,
        maxTotalMarks: evaluation?.maxTotalMarks ?? assessment.totalMarks,
        pendingManualCount,
        totalQuestions: assessment.questions.length,
        updatedAt: evaluation?.updatedAt ?? null,
      });
    }

    return items.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  async getEvaluationReview(actor: AuthenticatedActor, id: string): Promise<EvaluationReviewDto> {
    this.assertEvaluatorRole(actor);

    const evaluation = await this.evaluationRepo.findById(id);
    if (!evaluation) throw new NotFoundException('Evaluation not found.');

    const assessment = await this.assessments.getAssessmentById(evaluation.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found.');
    this.assertCanAccessAssessment(actor, assessment);

    const attempt = await this.examinations.getAttemptById(evaluation.attemptId);
    if (!attempt) throw new NotFoundException('Submitted examination attempt not found.');

    return this.buildReviewDto(evaluation, assessment, attempt);
  }

  async autoEvaluateAttempt(
    actor: AuthenticatedActor,
    attemptId: string,
  ): Promise<EvaluationReviewDto> {
    this.assertEvaluatorRole(actor);

    const attempt = await this.examinations.getAttemptById(attemptId);
    if (!attempt) throw new NotFoundException('Examination attempt not found.');

    const assessment = await this.assessments.getAssessmentById(attempt.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found.');
    this.assertCanAccessAssessment(actor, assessment);

    if (attempt.status !== 'SUBMITTED' || !attempt.submittedAt) {
      throw new ConflictException('Only submitted examination attempts can be evaluated.');
    }

    const existing = await this.evaluationRepo.findByAttemptId(attempt.id);
    if (existing?.status === 'FINALIZED') {
      throw new ConflictException('Finalized evaluations cannot be re-evaluated.');
    }

    const questionIds = assessment.questions.map((q) => q.questionId);
    const questionMap = await this.questionBank.getQuestionsForEvaluation(questionIds);
    const answerByQuestion = new Map(attempt.answers.map((a) => [a.questionId, a]));
    const existingByQuestion = new Map(
      (existing?.questionEvaluations ?? []).map((q) => [q.questionId, q]),
    );
    const now = new Date().toISOString();

    const preparedQuestions = assessment.questions.map((entry) => {
      const question = questionMap.get(entry.questionId);
      if (!question) {
        throw new BadRequestException(
          `Missing question definition from Question Bank: ${entry.questionId}`,
        );
      }
      const maxMarks = this.resolveQuestionMaxMarks(
        assessment,
        entry.questionId,
        question.maxMarks,
      );
      const answer = answerByQuestion.get(entry.questionId);
      const previous = existingByQuestion.get(entry.questionId);

      // Preserve existing manual/hybrid grades if re-running auto-evaluation on an in-progress record.
      if (
        previous &&
        (previous.source === 'MANUAL' || previous.source === 'HYBRID') &&
        previous.awardedMarks !== null
      ) {
        return {
          questionId: entry.questionId,
          studentAnswerId: answer?.id ?? null,
          maxMarks,
          awardedMarks: previous.awardedMarks,
          isCorrect: previous.isCorrect,
          requiresManualReview: false,
          source: previous.source,
          remarks: previous.remarks,
          gradedBy: previous.gradedBy,
          gradedAt: previous.gradedAt,
        };
      }

      const graded = gradeObjectiveQuestion(question, maxMarks, answer);
      return {
        questionId: entry.questionId,
        studentAnswerId: answer?.id ?? null,
        maxMarks,
        awardedMarks: graded.awardedMarks,
        isCorrect: graded.isCorrect,
        requiresManualReview: graded.requiresManualReview,
        source: graded.source,
        remarks: previous?.remarks ?? null,
        gradedBy: graded.source === 'AUTO' ? actor.sub : (previous?.gradedBy ?? null),
        gradedAt: graded.source === 'AUTO' ? now : (previous?.gradedAt ?? null),
      };
    });

    const totals = computeEvaluationTotals(
      preparedQuestions,
      assessment.passingMarks,
      assessment.totalMarks,
    );

    const saved = existing
      ? await this.evaluationRepo.replaceUnfinalizedAutoScores(
          existing.id,
          actor.sub,
          totals.autoScore,
          totals.manualScore,
          totals.totalScore,
          totals.status,
          preparedQuestions,
        )
      : await this.evaluationRepo.createWithQuestions({
          attemptId: attempt.id,
          assessmentId: assessment.id,
          studentId: attempt.studentId,
          evaluatorId: actor.sub,
          status: totals.status,
          autoScore: totals.autoScore,
          manualScore: totals.manualScore,
          totalScore: totals.totalScore,
          maxTotalMarks: assessment.totalMarks,
          passingMarks: assessment.passingMarks,
          questionEvaluations: preparedQuestions,
        });

    return this.buildReviewDto(saved, assessment, attempt);
  }

  async saveManualGrade(
    actor: AuthenticatedActor,
    evaluationId: string,
    questionId: string,
    dto: ManualGradeRequestDto,
  ): Promise<EvaluationReviewDto> {
    this.assertEvaluatorRole(actor);

    const evaluation = await this.evaluationRepo.findById(evaluationId);
    if (!evaluation) throw new NotFoundException('Evaluation not found.');

    const assessment = await this.assessments.getAssessmentById(evaluation.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found.');
    this.assertCanAccessAssessment(actor, assessment);

    if (evaluation.status === 'FINALIZED') {
      throw new ConflictException('Finalized evaluations cannot be modified.');
    }

    const questionEval = evaluation.questionEvaluations.find((q) => q.questionId === questionId);
    if (!questionEval) {
      throw new NotFoundException('Question is not part of this evaluation.');
    }

    const validation = validateAwardedMarks(dto.awardedMarks, questionEval.maxMarks);
    if (!validation.ok) {
      throw new BadRequestException(validation.reason);
    }

    const questionMap = await this.questionBank.getQuestionsForEvaluation([questionId]);
    const question = questionMap.get(questionId);
    const source = question && isObjectiveQuestionType(question.questionType) ? 'HYBRID' : 'MANUAL';

    const updated = await this.evaluationRepo.updateQuestionGradeTransactionally({
      evaluationId,
      questionId,
      awardedMarks: validation.value,
      remarks: dto.remarks === undefined ? questionEval.remarks : dto.remarks,
      source,
      requiresManualReview: false,
      gradedBy: actor.sub,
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

    const attempt = await this.examinations.getAttemptById(updated.attemptId);
    if (!attempt) throw new NotFoundException('Submitted examination attempt not found.');

    return this.buildReviewDto(updated, assessment, attempt);
  }

  async saveOverallFeedback(
    actor: AuthenticatedActor,
    evaluationId: string,
    dto: OverallFeedbackRequestDto,
  ): Promise<EvaluationReviewDto> {
    this.assertEvaluatorRole(actor);

    const evaluation = await this.evaluationRepo.findById(evaluationId);
    if (!evaluation) throw new NotFoundException('Evaluation not found.');

    const assessment = await this.assessments.getAssessmentById(evaluation.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found.');
    this.assertCanAccessAssessment(actor, assessment);

    if (evaluation.status === 'FINALIZED') {
      throw new ConflictException('Finalized evaluations cannot be modified.');
    }

    const updated = await this.evaluationRepo.updateOverallFeedback(
      evaluationId,
      actor.sub,
      dto.overallFeedback,
    );

    const attempt = await this.examinations.getAttemptById(updated.attemptId);
    if (!attempt) throw new NotFoundException('Submitted examination attempt not found.');

    return this.buildReviewDto(updated, assessment, attempt);
  }

  async finalizeEvaluation(
    actor: AuthenticatedActor,
    evaluationId: string,
    dto: FinalizeEvaluationRequestDto,
  ): Promise<FinalizedEvaluationDto> {
    this.assertEvaluatorRole(actor);

    const evaluation = await this.evaluationRepo.findById(evaluationId);
    if (!evaluation) throw new NotFoundException('Evaluation not found.');

    const assessment = await this.assessments.getAssessmentById(evaluation.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found.');
    this.assertCanAccessAssessment(actor, assessment);

    if (evaluation.status === 'FINALIZED') {
      throw new ConflictException('Evaluation is already finalized.');
    }

    const totals = computeEvaluationTotals(
      evaluation.questionEvaluations,
      evaluation.passingMarks,
      evaluation.maxTotalMarks,
    );

    if (!totals.readyToFinalize) {
      throw new ConflictException(
        `Cannot finalize: ${totals.pendingManualCount} question(s) still require grading.`,
      );
    }

    const feedback =
      dto.overallFeedback === undefined ? evaluation.overallFeedback : dto.overallFeedback;
    const finalizedAt = new Date().toISOString();

    const finalized = await this.evaluationRepo.finalizeTransactionally({
      evaluationId,
      finalizedBy: actor.sub,
      finalizedAt,
      overallFeedback: feedback,
      autoScore: totals.autoScore,
      manualScore: totals.manualScore,
      totalScore: totals.totalScore,
      passed: totals.passed,
    });

    return this.toFinalizedDto(finalized);
  }

  /**
   * Authoritative finalized evaluation contract for Team I (Results & Analytics).
   * Strictly rejects unfinalized evaluations and unauthorized roles/teachers.
   */
  async getFinalizedEvaluationForResults(
    actor: AuthenticatedActor,
    evaluationId: string,
  ): Promise<FinalizedEvaluationDto> {
    this.assertEvaluatorRole(actor);

    const evaluation = await this.evaluationRepo.findById(evaluationId);
    if (!evaluation) throw new NotFoundException('Evaluation not found.');

    const assessment = await this.assessments.getAssessmentById(evaluation.assessmentId);
    if (!assessment) throw new NotFoundException('Assessment not found.');
    this.assertCanAccessAssessment(actor, assessment);

    if (evaluation.status !== 'FINALIZED') {
      throw new ConflictException('Evaluation has not been finalized yet.');
    }

    return this.toFinalizedDto(evaluation);
  }

  private toFinalizedDto(record: EvaluationRecord): FinalizedEvaluationDto {
    if (record.status !== 'FINALIZED' || !record.finalizedAt || !record.finalizedBy) {
      throw new ConflictException('Evaluation record is not finalized.');
    }

    return {
      evaluationId: record.id,
      attemptId: record.attemptId,
      assessmentId: record.assessmentId,
      studentId: record.studentId,
      status: 'FINALIZED',
      autoScore: record.autoScore,
      manualScore: record.manualScore,
      totalScore: record.totalScore,
      maxTotalMarks: record.maxTotalMarks,
      passingMarks: record.passingMarks,
      passed: record.passed ?? record.totalScore >= record.passingMarks,
      overallFeedback: record.overallFeedback,
      finalizedAt: record.finalizedAt,
      finalizedBy: record.finalizedBy,
      questionScores: record.questionEvaluations.map((q) => ({
        questionId: q.questionId,
        maxMarks: q.maxMarks,
        awardedMarks: q.awardedMarks ?? 0,
        isCorrect: q.isCorrect,
        source: q.source,
        remarks: q.remarks,
      })),
    };
  }

  private async buildReviewDto(
    evaluation: EvaluationRecord,
    assessment: AssessmentEvaluationContract,
    attempt: SubmittedAttemptContract,
  ): Promise<EvaluationReviewDto> {
    const questionIds = assessment.questions.map((q) => q.questionId);
    const questionMap = await this.questionBank.getQuestionsForEvaluation(questionIds);
    const answerByQuestion = new Map(attempt.answers.map((a) => [a.questionId, a]));
    const evalByQuestion = new Map(evaluation.questionEvaluations.map((q) => [q.questionId, q]));

    const questions: QuestionReviewItem[] = [];
    for (const entry of [...assessment.questions].sort((a, b) => a.orderIndex - b.orderIndex)) {
      const q = questionMap.get(entry.questionId);
      const qe = evalByQuestion.get(entry.questionId);
      if (!q || !qe) continue;

      const answer = answerByQuestion.get(entry.questionId);
      questions.push({
        questionEvaluationId: qe.id,
        questionId: q.id,
        studentAnswerId: qe.studentAnswerId,
        orderIndex: entry.orderIndex,
        prompt: q.prompt,
        questionType: q.questionType,
        maxMarks: qe.maxMarks,
        options: q.options,
        referenceAnswer: q.referenceAnswer,
        studentSelectedOptionIds: answer?.selectedOptionIds ?? [],
        studentTextAnswer: answer?.textAnswer ?? null,
        awardedMarks: qe.awardedMarks,
        isCorrect: qe.isCorrect,
        requiresManualReview: qe.requiresManualReview,
        source: qe.source,
        remarks: qe.remarks,
        gradedBy: qe.gradedBy,
        gradedAt: qe.gradedAt,
      });
    }

    const pendingManualCount = evaluation.questionEvaluations.filter(
      (q) => q.awardedMarks === null,
    ).length;

    return {
      id: evaluation.id,
      attemptId: evaluation.attemptId,
      assessmentId: evaluation.assessmentId,
      assessmentTitle: assessment.title,
      studentId: evaluation.studentId,
      studentDisplayName: attempt.studentDisplayName,
      studentIdentifier: attempt.studentIdentifier,
      submittedAt: attempt.submittedAt ?? '',
      evaluatorId: evaluation.evaluatorId,
      status: evaluation.status,
      autoScore: evaluation.autoScore,
      manualScore: evaluation.manualScore,
      totalScore: evaluation.totalScore,
      maxTotalMarks: evaluation.maxTotalMarks,
      passingMarks: evaluation.passingMarks,
      passed: evaluation.passed,
      pendingManualCount,
      overallFeedback: evaluation.overallFeedback,
      finalizedAt: evaluation.finalizedAt,
      finalizedBy: evaluation.finalizedBy,
      updatedAt: evaluation.updatedAt,
      questions,
    };
  }
}

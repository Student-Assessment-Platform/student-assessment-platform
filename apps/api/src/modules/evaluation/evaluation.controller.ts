import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type {
  EvaluationDashboardSummaryDto,
  EvaluationReviewDto,
  FinalizedEvaluationDto,
  SubmissionQueueItemDto,
} from '@sap/types';
import type { z } from 'zod';
import {
  finalizeEvaluationRequestSchema,
  idParamSchema,
  manualGradeRequestSchema,
  overallFeedbackRequestSchema,
  submissionQueueQuerySchema,
} from './evaluation.dto.js';
import { ApiExceptionFilter } from './evaluation.filters.js';
import {
  EvaluationAuthGuard,
  EvaluationRolesGuard,
  Roles,
  type AuthenticatedRequest,
} from './evaluation.guards.js';
import { EvaluationService } from './evaluation.service.js';

function parseWithSchema<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new BadRequestException({
      message: 'Validation failed',
      details: result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  }
  return result.data;
}

/**
 * Team H — Evaluation & Grading Management Controller
 *
 * SECURITY:
 * - Protected by default-deny Keycloak JWT authentication & RBAC guards.
 * - `STUDENT` users are strictly denied (`403 Forbidden`) on all routes.
 * - Teacher assessment ownership is enforced server-side inside EvaluationService.
 * - All request payloads use strict Zod allowlists rejecting client-supplied totals/statuses.
 *
 * STATUS: Proposed endpoints pending formal API Contract Request approval in docs/API_CONTRACTS.md.
 */
@ApiTags('Evaluations (Team H — Proposed)')
@ApiBearerAuth()
@Controller('evaluations')
@UseFilters(ApiExceptionFilter)
@UseGuards(EvaluationAuthGuard, EvaluationRolesGuard)
@Roles('ADMIN', 'TEACHER')
export class EvaluationController {
  constructor(@Inject(EvaluationService) private readonly evaluationService: EvaluationService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Role- and scope-filtered evaluation dashboard summary' })
  async getDashboard(@Req() req: AuthenticatedRequest): Promise<EvaluationDashboardSummaryDto> {
    return this.evaluationService.getDashboardSummary(req.user!);
  }

  @Get('submissions')
  @ApiOperation({ summary: 'List submitted examination attempts queued for evaluation' })
  async listSubmissions(
    @Req() req: AuthenticatedRequest,
    @Query() rawQuery: Record<string, unknown>,
  ): Promise<SubmissionQueueItemDto[]> {
    const query = parseWithSchema(submissionQueueQuerySchema, rawQuery);
    return this.evaluationService.listSubmissions(req.user!, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get faculty answer-review payload for an evaluation' })
  async getEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id') rawId: string,
  ): Promise<EvaluationReviewDto> {
    const id = parseWithSchema(idParamSchema, rawId);
    return this.evaluationService.getEvaluationReview(req.user!, id);
  }

  @Post('attempts/:attemptId/auto-evaluate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Run deterministic server-side objective auto-evaluation' })
  async autoEvaluateAttempt(
    @Req() req: AuthenticatedRequest,
    @Param('attemptId') rawAttemptId: string,
  ): Promise<EvaluationReviewDto> {
    const attemptId = parseWithSchema(idParamSchema, rawAttemptId);
    return this.evaluationService.autoEvaluateAttempt(req.user!, attemptId);
  }

  @Put(':id/questions/:questionId/grade')
  @ApiOperation({ summary: 'Save manual marks and remarks for a single question' })
  async saveManualGrade(
    @Req() req: AuthenticatedRequest,
    @Param('id') rawId: string,
    @Param('questionId') rawQuestionId: string,
    @Body() rawBody: unknown,
  ): Promise<EvaluationReviewDto> {
    const id = parseWithSchema(idParamSchema, rawId);
    const questionId = parseWithSchema(idParamSchema, rawQuestionId);
    const body = parseWithSchema(manualGradeRequestSchema, rawBody);
    return this.evaluationService.saveManualGrade(req.user!, id, questionId, body);
  }

  @Put(':id/feedback')
  @ApiOperation({ summary: 'Save plain-text overall evaluation feedback' })
  async saveOverallFeedback(
    @Req() req: AuthenticatedRequest,
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
  ): Promise<EvaluationReviewDto> {
    const id = parseWithSchema(idParamSchema, rawId);
    const body = parseWithSchema(overallFeedbackRequestSchema, rawBody);
    return this.evaluationService.saveOverallFeedback(req.user!, id, body);
  }

  @Post(':id/finalize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Transactionally lock and finalize an evaluation' })
  async finalizeEvaluation(
    @Req() req: AuthenticatedRequest,
    @Param('id') rawId: string,
    @Body() rawBody: unknown,
  ): Promise<FinalizedEvaluationDto> {
    const id = parseWithSchema(idParamSchema, rawId);
    const body = parseWithSchema(finalizeEvaluationRequestSchema, rawBody ?? {});
    return this.evaluationService.finalizeEvaluation(req.user!, id, body);
  }

  @Get(':id/finalized')
  @ApiOperation({ summary: 'Authoritative finalized evaluation DTO for Team I integration' })
  async getFinalizedForResults(
    @Req() req: AuthenticatedRequest,
    @Param('id') rawId: string,
  ): Promise<FinalizedEvaluationDto> {
    const id = parseWithSchema(idParamSchema, rawId);
    return this.evaluationService.getFinalizedEvaluationForResults(req.user!, id);
  }
}

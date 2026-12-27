import { Module, type OnModuleDestroy, Inject, Injectable } from '@nestjs/common';
import {
  InMemoryEvaluationRepository,
  MockAssessmentAdapter,
  MockExaminationAdapter,
  MockQuestionBankAdapter,
} from './evaluation.adapters.js';
import { EvaluationController } from './evaluation.controller.js';
import {
  EvaluationAuthGuard,
  EvaluationRolesGuard,
  KeycloakJwtVerifier,
} from './evaluation.guards.js';
import { PrismaEvaluationRepository, type PrismaClientLike } from './evaluation.repository.js';
import { EvaluationService } from './evaluation.service.js';
import {
  ASSESSMENT_PORT,
  AUTH_TOKEN_VERIFIER,
  EVALUATION_REPOSITORY,
  EXAMINATION_PORT,
  PRISMA_CLIENT_PORT,
  QUESTION_BANK_PORT,
} from './evaluation.types.js';

interface DisconnectablePrismaClient extends PrismaClientLike {
  $disconnect(): Promise<void>;
}

const usePrisma = () => process.env.USE_PRISMA_EVALUATION === 'true';

/**
 * Cleanly disconnects the dynamically loaded PrismaClient on shutdown when
 * `USE_PRISMA_EVALUATION=true`. Dynamic import preserves CI compatibility
 * when `--ignore-scripts` skips `prisma generate`.
 */
@Injectable()
export class PrismaLifecycleHook implements OnModuleDestroy {
  constructor(
    @Inject(PRISMA_CLIENT_PORT)
    private readonly prisma: DisconnectablePrismaClient | null,
  ) {}

  async onModuleDestroy(): Promise<void> {
    if (this.prisma && typeof this.prisma.$disconnect === 'function') {
      await this.prisma.$disconnect();
    }
  }
}

/**
 * Team H — Evaluation & Grading Module
 *
 * - Set `USE_PRISMA_EVALUATION=true` with a valid `DATABASE_URL` (after `prisma generate`)
 *   to bind PostgreSQL via `PrismaEvaluationRepository`.
 * - Without `USE_PRISMA_EVALUATION=true`, binds `InMemoryEvaluationRepository` for
 *   standalone tests and Phase 1–2 preview.
 * - Upstream modules (Teams D, E, G) remain mocked via typed ports until those teams
 *   merge their finalized implementations into `main`.
 */
@Module({
  controllers: [EvaluationController],
  providers: [
    EvaluationService,
    EvaluationAuthGuard,
    EvaluationRolesGuard,
    InMemoryEvaluationRepository,
    PrismaLifecycleHook,
    { provide: AUTH_TOKEN_VERIFIER, useClass: KeycloakJwtVerifier },
    { provide: QUESTION_BANK_PORT, useClass: MockQuestionBankAdapter },
    { provide: ASSESSMENT_PORT, useClass: MockAssessmentAdapter },
    { provide: EXAMINATION_PORT, useClass: MockExaminationAdapter },
    {
      provide: PRISMA_CLIENT_PORT,
      useFactory: async (): Promise<DisconnectablePrismaClient | null> => {
        if (!usePrisma()) return null;
        const prismaModule = (await import('@prisma/client')) as unknown as {
          PrismaClient: new () => DisconnectablePrismaClient;
        };
        return new prismaModule.PrismaClient();
      },
    },
    {
      provide: EVALUATION_REPOSITORY,
      inject: [PRISMA_CLIENT_PORT, InMemoryEvaluationRepository],
      useFactory: (
        prisma: DisconnectablePrismaClient | null,
        inMemory: InMemoryEvaluationRepository,
      ) => {
        if (prisma && usePrisma()) {
          return new PrismaEvaluationRepository(prisma);
        }
        return inMemory;
      },
    },
  ],
  exports: [EvaluationService],
})
export class EvaluationModule {}

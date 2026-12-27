-- CreateEnum
CREATE TYPE "EvaluationStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'READY_TO_FINALIZE', 'FINALIZED');

-- CreateEnum
CREATE TYPE "QuestionEvaluationSource" AS ENUM ('AUTO', 'MANUAL', 'HYBRID');

-- CreateTable
CREATE TABLE "evaluations" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "assessment_id" TEXT NOT NULL,
    "student_id" TEXT NOT NULL,
    "evaluator_id" TEXT,
    "status" "EvaluationStatus" NOT NULL DEFAULT 'PENDING',
    "auto_score" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "manual_score" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "total_score" DECIMAL(8,2) NOT NULL DEFAULT 0,
    "max_total_marks" DECIMAL(8,2) NOT NULL,
    "passing_marks" DECIMAL(8,2) NOT NULL,
    "passed" BOOLEAN,
    "overall_feedback" TEXT,
    "finalized_at" TIMESTAMP(3),
    "finalized_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "evaluations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "evaluations_max_marks_non_negative" CHECK ("max_total_marks" >= 0),
    CONSTRAINT "evaluations_passing_bounds" CHECK ("passing_marks" >= 0 AND "passing_marks" <= "max_total_marks"),
    CONSTRAINT "evaluations_scores_non_negative" CHECK ("auto_score" >= 0 AND "manual_score" >= 0 AND "total_score" >= 0),
    CONSTRAINT "evaluations_total_lte_max" CHECK ("total_score" <= "max_total_marks")
);

-- CreateTable
CREATE TABLE "question_evaluations" (
    "id" TEXT NOT NULL,
    "evaluation_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "student_answer_id" TEXT,
    "max_marks" DECIMAL(8,2) NOT NULL,
    "awarded_marks" DECIMAL(8,2),
    "is_correct" BOOLEAN,
    "requires_manual_review" BOOLEAN NOT NULL DEFAULT false,
    "source" "QuestionEvaluationSource" NOT NULL,
    "remarks" TEXT,
    "graded_by" TEXT,
    "graded_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "question_evaluations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "question_evaluations_max_marks_non_negative" CHECK ("max_marks" >= 0),
    CONSTRAINT "question_evaluations_awarded_bounds" CHECK ("awarded_marks" IS NULL OR ("awarded_marks" >= 0 AND "awarded_marks" <= "max_marks"))
);

-- CreateIndex
CREATE UNIQUE INDEX "evaluations_attempt_id_key" ON "evaluations"("attempt_id");

-- CreateIndex
CREATE INDEX "evaluations_assessment_id_status_idx" ON "evaluations"("assessment_id", "status");

-- CreateIndex
CREATE INDEX "evaluations_student_id_status_idx" ON "evaluations"("student_id", "status");

-- CreateIndex
CREATE INDEX "evaluations_evaluator_id_status_idx" ON "evaluations"("evaluator_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "question_evaluations_evaluation_id_question_id_key" ON "question_evaluations"("evaluation_id", "question_id");

-- CreateIndex
CREATE INDEX "question_evaluations_evaluation_id_idx" ON "question_evaluations"("evaluation_id");

-- CreateIndex
CREATE INDEX "question_evaluations_question_id_idx" ON "question_evaluations"("question_id");

-- AddForeignKey
ALTER TABLE "question_evaluations" ADD CONSTRAINT "question_evaluations_evaluation_id_fkey" FOREIGN KEY ("evaluation_id") REFERENCES "evaluations"("id") ON DELETE CASCADE ON UPDATE CASCADE;


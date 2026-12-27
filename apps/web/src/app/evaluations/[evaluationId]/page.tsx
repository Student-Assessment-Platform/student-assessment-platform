import { EvaluationReviewView } from '@/features/evaluation';

export default async function EvaluationDetailPage({
  params,
}: {
  params: Promise<{ evaluationId: string }>;
}) {
  const { evaluationId } = await params;
  return <EvaluationReviewView evaluationId={evaluationId} />;
}

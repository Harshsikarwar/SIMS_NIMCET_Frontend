import CBTAnalysisView from "@/components/CBT/CBTAnalysisView";

interface CBTAnalysisPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function CBTAnalysisPage({
  params,
}: CBTAnalysisPageProps) {
  const { sessionId } = await params;
  return <CBTAnalysisView sessionId={sessionId} />;
}

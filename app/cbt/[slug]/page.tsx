import CBTShell from "@/components/CBT/CBTShell";

interface CBTPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CBTPage({ params }: CBTPageProps) {
  const { slug } = await params;
  return <CBTShell slug={slug} />;
}

import SeriesTestsView from "@/components/TestSeries/SeriesTestsView";

interface SeriesDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function SeriesDetailPage({
  params,
}: SeriesDetailPageProps) {
  const { slug } = await params;

  return (
    <main className="min-h-screen bg-[#ffe3c3] px-4 py-10 text-[#171717] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <SeriesTestsView slug={slug} />
      </div>
    </main>
  );
}

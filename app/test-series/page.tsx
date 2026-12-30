import type { Metadata } from "next";
import TestSeriesList from "@/components/TestSeries/TestSeriesList";

export const metadata: Metadata = {
  title: "NIMCET Test Series | SIMS Raipur",
  description:
    "Explore SIMS Raipur NIMCET CBT test series with full-length mock tests, weekly review tests, and detailed performance tracking.",
};

export default function TestSeriesPage() {
  return (
    <main className="min-h-screen bg-[#ffe3c3] px-4 py-12 text-[#171717] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 space-y-3">
          <span className="inline-block rounded-md bg-[#171717] px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-[#ffe3c3]">
            CBT Test Series
          </span>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            SIMS Raipur{" "}
            <span className="text-[#b45309]">NIMCET Test Series</span>
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#171717]/80 sm:text-base">
            Practice in a real NIMCET Computer Based Test environment with
            curated mock tests, timed sections, and instant scorecards.
          </p>
        </header>

        <TestSeriesList />
      </div>
    </main>
  );
}

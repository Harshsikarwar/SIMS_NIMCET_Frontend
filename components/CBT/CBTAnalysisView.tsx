"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CBTResult from "./CBTResult";
import type { ResultPayload } from "./types";
import "./CBT.css";

interface CBTAnalysisViewProps {
  sessionId: string;
}

export default function CBTAnalysisView({ sessionId }: CBTAnalysisViewProps) {
  const router = useRouter();
  const [result, setResult] = useState<ResultPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadResult() {
      try {
        const res = await fetch(
          `/api/test-series/sessions/${encodeURIComponent(sessionId)}/result/`,
          { credentials: "include", cache: "no-store" }
        );

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data.detail || "Unable to load analysis for this attempt."
          );
        }

        if (active) setResult(data as ResultPayload);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load analysis."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadResult();
    return () => {
      active = false;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <main className="cbt-page flex min-h-[70vh] items-center justify-center px-4 py-12">
        <p className="font-mono text-sm font-bold text-[var(--cbt-ink)]">
          Loading attempt analysis...
        </p>
      </main>
    );
  }

  if (error || !result) {
    return (
      <main className="cbt-page px-4 py-12">
        <div className="mx-auto max-w-xl rounded-2xl border-2 border-[var(--cbt-border)] bg-[var(--cbt-surface)] p-6 text-center shadow-[4px_4px_0_var(--cbt-shadow)]">
          <p className="font-mono text-sm font-bold text-red-700">
            {error || "Analysis not found."}
          </p>
          <Link href="/test-series" className="cbt-btn mt-4 inline-flex">
            ← Back to Test Series
          </Link>
        </div>
      </main>
    );
  }

  return (
    <CBTResult
      result={result}
      isDark={isDark}
      onBackToIntro={() => router.push(`/cbt/${result.test_slug}`)}
    />
  );
}

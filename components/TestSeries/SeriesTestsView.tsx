"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AttemptSummary, MockTestItem, TestSeriesItem } from "./TestSeriesCard";
import "./TestSeries.css";

interface SeriesTestsViewProps {
  slug: string;
}

function formatAttemptDate(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function SeriesTestsView({ slug }: SeriesTestsViewProps) {
  const [series, setSeries] = useState<TestSeriesItem | null>(null);
  const [tests, setTests] = useState<MockTestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openAttempts, setOpenAttempts] = useState<Record<number, boolean>>({});

  const toggleAttempts = (testId: number) => {
    setOpenAttempts((prev) => ({ ...prev, [testId]: !prev[testId] }));
  };

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [seriesRes, testsRes] = await Promise.all([
          fetch(`/api/test-series/${encodeURIComponent(slug)}/`, {
            credentials: "include",
            cache: "no-store",
          }),
          fetch(
            `/api/test-series/tests/?test_series=${encodeURIComponent(slug)}`,
            {
              credentials: "include",
              cache: "no-store",
            }
          ),
        ]);

        if (!seriesRes.ok) {
          throw new Error("Test series not found.");
        }

        const seriesData: TestSeriesItem = await seriesRes.json();
        const testsData: MockTestItem[] = testsRes.ok ? await testsRes.json() : [];

        if (active) {
          setSeries(seriesData);
          setTests(testsData);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load test series."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="ts-skeleton" />
        <div className="ts-skeleton" />
      </div>
    );
  }

  if (error || !series) {
    return (
      <div className="ts-empty space-y-4">
        <p className="font-mono text-sm font-bold text-red-700">
          {error || "Test series not found."}
        </p>
        <Link href="/test-series" className="ts-cta max-w-xs">
          ← Back to Test Series
        </Link>
      </div>
    );
  }

  const effectiveNum = parseFloat(series.effective_price);
  const isFreeSeries = Number.isFinite(effectiveNum) && effectiveNum === 0;

  return (
    <div className="space-y-6">
      <Link
        href="/test-series"
        className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[var(--ts-ink)] underline-offset-4 hover:underline"
      >
        ← Back to Test Series
      </Link>

      {/* Series Header */}
      <section className="rounded-2xl border-2 border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 shadow-[5px_5px_0_var(--ts-shadow)]">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="ts-chip-dark">
            {tests.length} CBT {tests.length === 1 ? "Test" : "Tests"}
          </span>
          <span className="ts-chip-light">
            {isFreeSeries ? "Free Series" : `₹${series.effective_price}`}
          </span>
          <span className="ts-chip-light">
            {series.validity_days} Days Validity
          </span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-[var(--ts-ink)] sm:text-3xl">
          {series.title}
        </h1>

        {series.description && (
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ts-muted)] sm:text-base">
            {series.description}
          </p>
        )}
      </section>

      {/* CBT List */}
      {tests.length === 0 ? (
        <div className="ts-empty">
          <p className="font-mono text-sm font-semibold text-[var(--ts-muted)]">
            No published CBT tests are available in this series yet.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {tests.map((test, idx) => {
            const maxAttempts = test.max_attempts ?? 0;
            const attemptsUsed = test.attempts_used ?? 0;
            const attempts: AttemptSummary[] = test.attempts ?? [];
            const hasInProgress = attempts.some((a) => a.status === "in_progress");
            const completedAttempts = attempts.filter(
              (a) => a.status === "submitted" || a.status === "auto_submitted"
            );
            const limitReached =
              maxAttempts > 0 && attemptsUsed >= maxAttempts && !hasInProgress;

            const ctaLabel = !test.is_unlocked
              ? "Enroll in Series First"
              : hasInProgress
              ? "Resume Test →"
              : limitReached
              ? "Max Attempts Reached"
              : attemptsUsed > 0
              ? "Start New Attempt →"
              : "Start Test →";

            return (
              <article
                key={test.id}
                className="rounded-2xl border-2 border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 shadow-[4px_4px_0_var(--ts-shadow)]"
              >
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="ts-chip-dark">CBT {idx + 1}</span>
                      <span className="ts-chip-light">
                        {test.duration_minutes} mins
                      </span>
                      <span className="ts-chip-light">
                        {test.question_count} Questions
                      </span>
                      <span className="ts-chip-light">
                        {test.total_marks} Marks
                      </span>
                    </div>

                    <h2 className="text-xl font-extrabold tracking-tight text-[var(--ts-ink)]">
                      {test.title}
                    </h2>

                    {test.description && (
                      <p className="text-sm leading-relaxed text-[var(--ts-muted)]">
                        {test.description}
                      </p>
                    )}

                    {/* Attempts Summary */}
                    <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs font-bold">
                      <span className="rounded-md border border-[var(--ts-border)] bg-[var(--ts-row-bg)] px-2.5 py-1 text-[var(--ts-ink)]">
                        Max Attempts:{" "}
                        {maxAttempts === 0 ? "Unlimited" : maxAttempts}
                      </span>
                      <span className="rounded-md border border-[var(--ts-border)] bg-[var(--ts-row-bg)] px-2.5 py-1 text-[var(--ts-ink)]">
                        Attempts Done:{" "}
                        {maxAttempts === 0
                          ? attemptsUsed
                          : `${attemptsUsed} / ${maxAttempts}`}
                      </span>
                    </div>
                  </div>

                  <div className="w-full shrink-0 md:w-52">
                    {test.is_unlocked && !limitReached ? (
                      <Link
                        href={`/cbt/${test.slug}`}
                        className={`ts-cta ${isFreeSeries ? "ts-cta--free" : ""}`}
                      >
                        {ctaLabel}
                      </Link>
                    ) : (
                      <button type="button" disabled className="ts-cta">
                        {ctaLabel}
                      </button>
                    )}
                  </div>
                </div>

                {/* Attempt History & Analysis Dropdown */}
                {completedAttempts.length > 0 && (
                  <div className="mt-4 border-t border-[var(--ts-border)]/20 pt-3">
                    <button
                      type="button"
                      onClick={() => toggleAttempts(test.id)}
                      className="ts-details-toggle"
                      aria-expanded={Boolean(openAttempts[test.id])}
                    >
                      <span>
                        Your Attempts &amp; Analysis ({completedAttempts.length})
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={`ts-details-arrow ${
                          openAttempts[test.id] ? "ts-details-arrow--open" : ""
                        }`}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </button>

                    <div
                      className={`ts-tests-drawer ${
                        openAttempts[test.id] ? "ts-tests-drawer--open" : ""
                      }`}
                    >
                      <div className="ts-tests-drawer-inner">
                        <ul className="mt-2.5 space-y-2">
                          {completedAttempts.map((att) => (
                            <li key={att.session_id} className="ts-test-row">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[var(--ts-ink)]">
                                  Attempt #{att.attempt_number}{" "}
                                  <span className="font-mono text-xs font-semibold text-[var(--ts-accent)]">
                                    · Score: {att.score ?? "0"} / {test.total_marks}
                                  </span>
                                </p>
                                <p className="font-mono text-[11px] text-[var(--ts-muted)]">
                                  {att.status === "auto_submitted"
                                    ? "Auto Submitted"
                                    : "Submitted"}
                                  {att.submitted_at
                                    ? ` · ${formatAttemptDate(att.submitted_at)}`
                                    : ""}
                                </p>
                              </div>

                              <Link
                                href={`/cbt/analysis/${att.session_id}`}
                                className="ts-test-mini-btn"
                              >
                                Analysis →
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

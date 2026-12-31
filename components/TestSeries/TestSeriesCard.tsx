"use client";

import { useState } from "react";
import Link from "next/link";

export interface AttemptSummary {
  session_id: number;
  attempt_number: number;
  status: "in_progress" | "submitted" | "auto_submitted";
  score: string | null;
  started_at: string | null;
  submitted_at: string | null;
}

export interface MockTestItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  access_type: "free" | "series" | "paid";
  test_series: number | null;
  test_series_slug: string | null;
  test_series_title: string | null;
  duration_minutes: number;
  total_marks: string;
  max_attempts?: number;
  question_count: number;
  is_unlocked: boolean;
  attempts_used: number;
  attempts?: AttemptSummary[];
}

export interface TestSeriesItem {
  id: number;
  title: string;
  slug: string;
  thumbnail?: string;
  description: string;
  price: string;
  discount_price: string | null;
  effective_price: string;
  total_tests: number;
  validity_days: number;
  is_active: boolean;
  created_at: string;
}

interface TestSeriesCardProps {
  series: TestSeriesItem;
  tests: MockTestItem[];
  isPurchased: boolean;
  isBuying: boolean;
  onBuy: (seriesId: number) => void;
  index?: number;
}

export default function TestSeriesCard({
  series,
  tests,
  isPurchased,
  isBuying,
  onBuy,
  index = 0,
}: TestSeriesCardProps) {
  const effectiveNum = parseFloat(series.effective_price);
  const isFreeSeries = Number.isFinite(effectiveNum) && effectiveNum === 0;
  const hasDiscount =
    !isFreeSeries &&
    series.discount_price !== null &&
    parseFloat(series.discount_price) < parseFloat(series.price);

  const testCount = tests.length > 0 ? tests.length : series.total_tests;
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <article
      className="ts-card"
      style={{ animationDelay: `${Math.min(index * 70, 350)}ms` }}
    >
      <div>
        {series.thumbnail ? (
          <div className="h-28 w-full overflow-hidden border-b-2 border-[var(--ts-border)] bg-[var(--ts-accent-soft)]">
            <img
              src={series.thumbnail}
              alt={series.title}
              className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
            />
          </div>
        ) : (
          <div
            className={`ts-card-banner ${
              isFreeSeries ? "ts-card-banner--free" : ""
            }`}
          >
            <span
              aria-hidden="true"
              className="ts-card-banner-symbol ts-card-banner-symbol--left"
            >
              {isFreeSeries ? "★" : "∑"}
            </span>
            <span
              aria-hidden="true"
              className="ts-card-banner-symbol ts-card-banner-symbol--right"
            >
              {isFreeSeries ? "π" : "∫"}
            </span>
            <span
              className={`ts-banner-badge ${
                isFreeSeries ? "ts-banner-badge--free" : ""
              }`}
            >
              {isFreeSeries ? "Free Starter Series" : "SIMS CBT Series"}
            </span>
          </div>
        )}

        <div className="p-4 pb-3">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="ts-chip-dark">
              {testCount} CBT {testCount === 1 ? "Test" : "Tests"}
            </span>
            <span className="ts-chip-light">
              {isPurchased
                ? "✓ Enrolled"
                : isFreeSeries
                ? "Instant Access"
                : `${series.validity_days} Days Validity`}
            </span>
          </div>

          <h2 className="text-lg font-extrabold leading-snug tracking-tight text-[var(--ts-ink)]">
            {series.title}
          </h2>

          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            className="ts-details-toggle mt-3"
            aria-expanded={detailsOpen}
          >
            <span>{detailsOpen ? "See less" : "See more"}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={`ts-details-arrow ${
                detailsOpen ? "ts-details-arrow--open" : ""
              }`}
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          <div
            className={`ts-tests-drawer ${
              detailsOpen ? "ts-tests-drawer--open" : ""
            }`}
          >
            <div className="ts-tests-drawer-inner">
              <p className="mt-3 text-sm leading-relaxed text-[var(--ts-muted)]">
                {series.description ||
                  "Full-length NIMCET pattern Computer Based Tests with detailed performance analysis."}
              </p>

              {tests.length > 0 && (
                <div className="mt-3">
                  <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ts-muted)]">
                    Included CBT {tests.length === 1 ? "Test" : `Tests (${tests.length})`}
                  </p>
                  <ul className="space-y-2">
                    {tests.map((test) => (
                      <li key={test.id} className="ts-test-row">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--ts-ink)]">
                            {test.title}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--ts-muted)]">
                            {test.duration_minutes} mins · {test.question_count} Qs
                            {test.attempts_used > 0
                              ? ` · Attempted ${test.attempts_used}x`
                              : ""}
                          </p>
                        </div>

                        {isPurchased ? (
                          <Link
                            href={`/cbt/${test.slug}`}
                            className="ts-test-mini-btn"
                          >
                            Start →
                          </Link>
                        ) : (
                          <span className="ts-test-lock">Enroll first</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--ts-border)]/20 p-4 pt-3">
        <div className="mb-3 flex items-baseline gap-2.5">
          {isFreeSeries ? (
            <>
              <span className="text-2xl font-black text-[var(--ts-free-ink)]">
                FREE
              </span>
              <span className="font-mono text-xs font-semibold text-[var(--ts-muted)]">
                No payment required
              </span>
            </>
          ) : (
            <>
              <span className="text-2xl font-black text-[var(--ts-accent)]">
                ₹{series.effective_price}
              </span>
              {hasDiscount && (
                <span className="text-sm font-medium text-[var(--ts-muted)] line-through">
                  ₹{series.price}
                </span>
              )}
            </>
          )}
        </div>

        {isPurchased ? (
          <Link
            href={`/test-series/${series.slug}`}
            className={`ts-cta ${isFreeSeries ? "ts-cta--free" : ""}`}
          >
            {isFreeSeries ? "Start Test →" : "Continue Series →"}
          </Link>
        ) : (
          <button
            type="button"
            disabled={isBuying}
            onClick={() => onBuy(series.id)}
            className={`ts-cta ${isFreeSeries ? "ts-cta--free" : ""}`}
          >
            {isFreeSeries ? "Enroll Free →" : "Enroll Now →"}
          </button>
        )}
      </div>
    </article>
  );
}

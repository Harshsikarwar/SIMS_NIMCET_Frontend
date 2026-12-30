"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import TestSeriesCard, { MockTestItem, TestSeriesItem } from "./TestSeriesCard";
import EnrollModal from "./EnrollModal";
import "./TestSeries.css";

interface PurchaseItem {
  id: number;
  test_series: number;
}

type SeriesFilter = "all" | "free" | "paid";

export default function TestSeriesList() {
  const router = useRouter();
  const [seriesList, setSeriesList] = useState<TestSeriesItem[]>([]);
  const [mockTests, setMockTests] = useState<MockTestItem[]>([]);
  const [purchasedIds, setPurchasedIds] = useState<Set<number>>(new Set());
  const [filter, setFilter] = useState<SeriesFilter>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeEnrollSeriesId, setActiveEnrollSeriesId] = useState<number | null>(
    null
  );
  const sliderRef = useRef<HTMLDivElement | null>(null);

  function scrollSlider(direction: "prev" | "next") {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: "smooth",
    });
  }

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const [seriesRes, testsRes, purchaseRes] = await Promise.all([
          fetch("/api/test-series/", { credentials: "include" }),
          fetch("/api/test-series/tests/", { credentials: "include" }),
          fetch("/api/test-series/my-purchases/", { credentials: "include" }),
        ]);

        if (!seriesRes.ok) {
          throw new Error("Failed to load test series.");
        }

        const seriesData: TestSeriesItem[] = await seriesRes.json();
        if (active) setSeriesList(seriesData);

        if (testsRes.ok && active) {
          const testsData: MockTestItem[] = await testsRes.json();
          setMockTests(testsData);
        }

        if (purchaseRes.ok && active) {
          const purchases: PurchaseItem[] = await purchaseRes.json();
          setPurchasedIds(new Set(purchases.map((p) => p.test_series)));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load test series."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, []);

  async function handleEnrolled(seriesId: number) {
    setPurchasedIds((prev) => {
      const next = new Set(prev);
      next.add(seriesId);
      return next;
    });

    // Refresh tests from unified API so server-side is_unlocked flags stay synced
    try {
      const testsRes = await fetch("/api/test-series/tests/", {
        credentials: "include",
      });
      if (testsRes.ok) {
        const testsData: MockTestItem[] = await testsRes.json();
        setMockTests(testsData);
      }
    } catch {
      // Non-blocking: UI already shows enrolled state optimistically
    }
  }

  // Group CBT mock tests under their parent TestSeries
  const testsBySeriesId = useMemo(() => {
    const map = new Map<number, MockTestItem[]>();
    for (const test of mockTests) {
      if (test.test_series !== null) {
        const list = map.get(test.test_series) || [];
        list.push(test);
        map.set(test.test_series, list);
      }
    }
    return map;
  }, [mockTests]);

  const unlinkedTests = useMemo(
    () => mockTests.filter((t) => t.test_series === null),
    [mockTests]
  );

  const displaySeries = useMemo(() => {
    const combined: Array<{ series: TestSeriesItem; tests: MockTestItem[] }> =
      seriesList.map((s) => ({
        series: s,
        tests: testsBySeriesId.get(s.id) || [],
      }));

    if (unlinkedTests.length > 0) {
      combined.unshift({
        series: {
          id: -1,
          title: "Free Starter Test Series",
          slug: "free-starter-test-series",
          description:
            "Try the SIMS Raipur NIMCET Computer Based Test interface with our complimentary mock test.",
          price: "0.00",
          discount_price: null,
          effective_price: "0.00",
          total_tests: unlinkedTests.length,
          validity_days: 365,
          is_active: true,
          created_at: "",
        },
        tests: unlinkedTests,
      });
    }

    if (filter === "free") {
      return combined.filter(
        ({ series }) => parseFloat(series.effective_price) === 0
      );
    }
    if (filter === "paid") {
      return combined.filter(
        ({ series }) => parseFloat(series.effective_price) > 0
      );
    }
    return combined;
  }, [seriesList, testsBySeriesId, unlinkedTests, filter]);

  const activeEnrollEntry =
    activeEnrollSeriesId !== null
      ? displaySeries.find((e) => e.series.id === activeEnrollSeriesId) || null
      : null;

  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div key={item} className="ts-skeleton" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-xl border-2 border-red-700 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">
          {error}
        </div>
      )}

      <div className="ts-filter-bar">
        <div className="ts-filter-group" role="tablist" aria-label="Filter test series">
          {(
            [
              { id: "all", label: "All Series" },
              { id: "free", label: "Free" },
              { id: "paid", label: "Paid" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={`ts-filter-pill ${
                filter === item.id ? "ts-filter-pill--active" : ""
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="ts-count-tag">
            {displaySeries.length} Series available
          </span>

          {displaySeries.length > 1 && (
            <div
              className={`ts-slider-controls ${
                displaySeries.length <= 3 ? "ts-slider-controls--mobile" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => scrollSlider("prev")}
                aria-label="Scroll test series left"
                className="ts-slider-btn"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => scrollSlider("next")}
                aria-label="Scroll test series right"
                className="ts-slider-btn"
              >
                →
              </button>
            </div>
          )}
        </div>
      </div>

      {displaySeries.length === 0 ? (
        <div className="ts-empty">
          <p className="font-mono text-sm font-semibold text-[var(--ts-muted)]">
            {filter === "all"
              ? "No active test series available right now. Check back soon!"
              : `No ${filter} test series available right now.`}
          </p>
        </div>
      ) : (
        <div
          ref={sliderRef}
          className={`ts-slider-track ${
            displaySeries.length > 3 ? "ts-slider-track--scroll" : ""
          }`}
        >
          {displaySeries.map(({ series, tests }, index) => (
            <TestSeriesCard
              key={series.id}
              series={series}
              tests={tests}
              isPurchased={purchasedIds.has(series.id)}
              isBuying={false}
              onBuy={(id) => setActiveEnrollSeriesId(id)}
              index={index}
            />
          ))}
        </div>
      )}

      {activeEnrollEntry && (
        <EnrollModal
          series={activeEnrollEntry.series}
          tests={activeEnrollEntry.tests}
          onClose={() => setActiveEnrollSeriesId(null)}
          onEnrolled={handleEnrolled}
          onRequireLogin={() => {
            setActiveEnrollSeriesId(null);
            router.push("/auth/login");
          }}
        />
      )}
    </div>
  );
}

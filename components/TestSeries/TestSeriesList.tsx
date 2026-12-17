"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import TestSeriesCard, { TestSeriesItem } from "./TestSeriesCard";

interface PurchaseItem {
  id: number;
  test_series: number;
}

export default function TestSeriesList() {
  const router = useRouter();
  const [seriesList, setSeriesList] = useState<TestSeriesItem[]>([]);
  const [purchasedIds, setPurchasedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buyingId, setBuyingId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      try {
        const res = await fetch("/api/test-series/", {
          credentials: "include",
        });
        if (!res.ok) {
          throw new Error("Failed to load test series.");
        }
        const data: TestSeriesItem[] = await res.json();
        if (active) {
          setSeriesList(data);
        }

        const purchaseRes = await fetch("/api/test-series/my-purchases/", {
          credentials: "include",
        });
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

  async function handleBuy(seriesId: number) {
    setBuyingId(seriesId);
    setStatusMessage(null);
    setError(null);

    try {
      const res = await fetch("/api/test-series/payments/create/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ test_series_id: seriesId }),
      });

      if (res.status === 401) {
        router.push("/auth/login");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Could not initiate payment.");
        return;
      }

      setStatusMessage(
        `Order #${data.id} created (₹${data.amount}). Online payment gateway integration will be enabled soon.`
      );
    } catch {
      setError("Network error while creating payment order.");
    } finally {
      setBuyingId(null);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-64 animate-pulse rounded-2xl border-2 border-[#171717]/20 bg-[#fff3e4]/60"
          />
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

      {statusMessage && (
        <div className="rounded-xl border-2 border-[#171717] bg-[#fff3e4] px-4 py-3 text-sm font-semibold text-[#171717]">
          {statusMessage}
        </div>
      )}

      {seriesList.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-10 text-center">
          <p className="font-mono text-sm font-semibold text-[#171717]/75">
            No active test series available right now. Check back soon!
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {seriesList.map((series) => (
            <TestSeriesCard
              key={series.id}
              series={series}
              isPurchased={purchasedIds.has(series.id)}
              isBuying={buyingId === series.id}
              onBuy={handleBuy}
            />
          ))}
        </div>
      )}
    </div>
  );
}

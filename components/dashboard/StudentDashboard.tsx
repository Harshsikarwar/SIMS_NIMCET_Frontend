"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface PurchaseItem {
  id: number;
  purchased_at: string;
  expires_at: string | null;
  is_active: boolean;
  test_series_detail: {
    id: number;
    title: string;
    total_tests: number;
  };
}

interface PaymentItem {
  id: number;
  test_series_title: string;
  amount: string;
  status: string;
  created_at: string;
}

export default function StudentDashboard({ username }: { username: string }) {
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/test-series/my-purchases/", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : []
      ),
      fetch("/api/test-series/my-payments/", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : []
      ),
    ])
      .then(([pData, payData]) => {
        setPurchases(pData);
        setPayments(payData);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Enrolled Series
          </div>
          <div className="mt-1 text-3xl font-black text-[#b45309]">
            {purchases.length}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Tests Attempted
          </div>
          <div className="mt-1 text-3xl font-black text-[#171717]">0</div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Student
          </div>
          <div className="mt-1 truncate text-xl font-black text-[#171717]">
            {username}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-black">My Purchased Test Series</h2>
          <Link
            href="/test-series"
            className="rounded-lg border-2 border-[#171717] bg-[#171717] px-3 py-1.5 text-xs font-bold text-[#ffe3c3] hover:bg-[#b45309] hover:border-[#b45309]"
          >
            Browse Test Series
          </Link>
        </div>

        {loading ? (
          <p className="text-sm text-[#171717]/70">Loading your courses...</p>
        ) : purchases.length === 0 ? (
          <p className="text-sm text-[#171717]/75">
            You haven&apos;t purchased any test series yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {purchases.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border-2 border-[#171717] bg-[#ffe3c3]/60 p-4"
              >
                <div className="font-bold text-[#171717]">
                  {item.test_series_detail.title}
                </div>
                <div className="mt-1 font-mono text-xs text-[#171717]/75">
                  {item.test_series_detail.total_tests} CBT Tests
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <h2 className="mb-3 text-xl font-black">Recent Payments</h2>
        {payments.length === 0 ? (
          <p className="text-sm text-[#171717]/75">No payment history yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#171717]/20 text-xs uppercase">
                  <th className="py-2">Test Series</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((pay) => (
                  <tr key={pay.id} className="border-b border-[#171717]/10">
                    <td className="py-2 font-semibold">{pay.test_series_title}</td>
                    <td className="py-2">₹{pay.amount}</td>
                    <td className="py-2 font-mono text-xs uppercase">{pay.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

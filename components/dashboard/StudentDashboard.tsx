"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import type { AuthUser } from "./DashboardShell";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

interface PurchaseItem {
  id: number;
  purchased_at: string;
  expires_at: string | null;
  is_active: boolean;
  test_series_detail: {
    id: number;
    title: string;
    slug: string;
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

interface PerformanceData {
  total_attempts: number;
  average_percentage: number;
  trend: Array<{
    test_name: string;
    score: number;
    max_score: number;
    percentage: number;
    attempted_at: string;
  }>;
  subject_accuracy: Record<string, number>;
}

type TabKey = "personal" | "series" | "performance";

export default function StudentDashboard({
  user,
  onUserUpdated,
}: {
  user: AuthUser;
  onUserUpdated?: (updated: AuthUser) => void;
}) {
  const [activeTab, setActiveTab] = useState<TabKey>("personal");
  const [purchases, setPurchases] = useState<PurchaseItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingProfile, setEditingProfile] = useState(false);
  const [firstName, setFirstName] = useState(user.first_name ?? "");
  const [lastName, setLastName] = useState(user.last_name ?? "");
  const [username, setUsername] = useState(user.username ?? "");
  const [phoneNumber, setPhoneNumber] = useState(user.phone_number ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/test-series/my-purchases/", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : []
      ),
      fetch("/api/test-series/my-payments/", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : []
      ),
      fetch("/api/test-series/my-performance/", { credentials: "include" }).then((r) =>
        r.ok ? r.json() : null
      ),
    ])
      .then(([pData, payData, perfData]) => {
        setPurchases(pData);
        setPayments(payData);
        setPerformance(perfData);
      })
      .finally(() => setLoading(false));
  }, []);

  // Scroll reveal animation for dashboard cards
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const nodes = root.querySelectorAll<HTMLElement>("[data-dash-reveal]");
    nodes.forEach((el) => {
      el.style.opacity = "0";
      el.style.transform = "translateY(16px)";
      el.style.transition = "opacity 0.45s ease, transform 0.45s ease";
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.style.opacity = "1";
            el.style.transform = "translateY(0)";
          }
        });
      },
      { threshold: 0.1 }
    );

    nodes.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeTab, loading]);

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ").trim() ||
    user.username;

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);

    if (phoneNumber && !/^\d{10}$/.test(phoneNumber)) {
      setProfileErr("Phone number must be exactly 10 digits.");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/user/", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          username,
          phone_number: phoneNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileErr(data.detail || "Could not update profile.");
        return;
      }
      const updatedUser: AuthUser = data?.user || data;
      onUserUpdated?.(updatedUser);
      setEditingProfile(false);
      setProfileMsg("Profile updated successfully.");
    } catch {
      setProfileErr("Network error while updating profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  const totalAttempts = performance?.total_attempts ?? 0;

  const trendChartData = {
    labels: performance?.trend.map((t) => t.test_name) ?? [],
    datasets: [
      {
        label: "Score (%)",
        data: performance?.trend.map((t) => t.percentage) ?? [],
        borderColor: "#b45309",
        backgroundColor: "rgba(180, 83, 9, 0.18)",
        borderWidth: 2.5,
        pointBackgroundColor: "#171717",
        pointRadius: 4,
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const subjectChartData = {
    labels: Object.keys(performance?.subject_accuracy ?? {}),
    datasets: [
      {
        label: "Accuracy (%)",
        data: Object.values(performance?.subject_accuracy ?? {}),
        backgroundColor: ["#b45309", "#171717", "#d97706", "#57534e"],
        borderColor: "#171717",
        borderWidth: 1.5,
        borderRadius: 6,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
      },
    },
  };

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3" data-dash-reveal>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Owned Test Series
          </div>
          <div className="mt-1 text-3xl font-black text-[#b45309]">
            {purchases.length}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Tests Attempted
          </div>
          <div className="mt-1 text-3xl font-black text-[#171717]">
            {totalAttempts}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Average Score
          </div>
          <div className="mt-1 text-3xl font-black text-[#171717]">
            {performance ? `${performance.average_percentage}%` : "0%"}
          </div>
        </div>
      </div>

      {/* Tabs (horizontal scroll on mobile) */}
      <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap" data-dash-reveal>
        {(
          [
            { key: "personal", label: "Personal Details" },
            { key: "series", label: "Owned Test Series" },
            { key: "performance", label: "Performance & Charts" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-xl border-2 border-[#171717] px-4 py-2 text-sm font-bold transition-colors ${
              activeTab === tab.key
                ? "bg-[#171717] text-[#ffe3c3]"
                : "bg-[#fff3e4] text-[#171717] hover:bg-[#171717]/10"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Personal Details */}
      {activeTab === "personal" && (
        <section
          data-dash-reveal
          className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-black">Personal Details</h2>
            <button
              type="button"
              onClick={() => {
                setEditingProfile((prev) => !prev);
                setProfileErr(null);
                setProfileMsg(null);
              }}
              className="cursor-pointer rounded-lg border-2 border-[#171717] bg-[#171717] px-3 py-1.5 text-xs font-bold text-[#ffe3c3] hover:bg-[#b45309] hover:border-[#b45309]"
            >
              {editingProfile ? "Cancel" : "Edit Profile"}
            </button>
          </div>

          {profileMsg && (
            <div className="mb-4 rounded-xl border border-green-700 bg-green-100 px-3 py-2 text-sm font-semibold text-green-900">
              {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="mb-4 rounded-xl border border-red-700 bg-red-100 px-3 py-2 text-sm font-semibold text-red-900">
              {profileErr}
            </div>
          )}

          {editingProfile ? (
            <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-xs font-bold uppercase text-[#171717]/75">
                  First Name
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#171717] bg-white px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs font-bold uppercase text-[#171717]/75">
                  Last Name
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-xl border-2 border-[#171717] bg-white px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs font-bold uppercase text-[#171717]/75">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full rounded-xl border-2 border-[#171717] bg-white px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-xs font-bold uppercase text-[#171717]/75">
                  Phone Number (10 digits)
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phoneNumber}
                  onChange={(e) =>
                    setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  className="w-full rounded-xl border-2 border-[#171717] bg-white px-3 py-2 text-sm font-semibold"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="cursor-pointer rounded-xl border-2 border-[#171717] bg-[#171717] px-5 py-2 text-sm font-bold text-[#ffe3c3] hover:bg-[#b45309] hover:border-[#b45309] disabled:opacity-60"
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          ) : (
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0 rounded-xl border border-[#171717]/20 bg-[#ffe3c3]/50 p-4">
                <dt className="font-mono text-xs font-bold uppercase text-[#171717]/65">
                  Full Name
                </dt>
                <dd className="mt-1 break-words font-bold text-[#171717]">{fullName}</dd>
              </div>
              <div className="min-w-0 rounded-xl border border-[#171717]/20 bg-[#ffe3c3]/50 p-4">
                <dt className="font-mono text-xs font-bold uppercase text-[#171717]/65">
                  Username
                </dt>
                <dd className="mt-1 break-words font-bold text-[#171717]">{user.username}</dd>
              </div>
              <div className="min-w-0 rounded-xl border border-[#171717]/20 bg-[#ffe3c3]/50 p-4">
                <dt className="font-mono text-xs font-bold uppercase text-[#171717]/65">
                  Email Address
                </dt>
                <dd className="mt-1 break-all font-bold text-[#171717]">{user.email}</dd>
              </div>
              <div className="min-w-0 rounded-xl border border-[#171717]/20 bg-[#ffe3c3]/50 p-4">
                <dt className="font-mono text-xs font-bold uppercase text-[#171717]/65">
                  Phone Number
                </dt>
                <dd className="mt-1 break-words font-bold text-[#171717]">
                  {user.phone_number || "Not provided"}
                </dd>
              </div>
            </dl>
          )}
        </section>
      )}

      {/* Tab 2: Owned Test Series & Payments */}
      {activeTab === "series" && (
        <div className="space-y-6">
          <section
            data-dash-reveal
            className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-black">My Owned Test Series</h2>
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
              <div
                className={`grid gap-4 sm:grid-cols-2 ${
                  purchases.length > 5 ? "max-h-72 overflow-y-auto pr-1" : ""
                }`}
              >
                {purchases.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#171717] bg-[#ffe3c3]/60 p-4"
                  >
                    <div>
                      <div className="font-bold text-[#171717]">
                        {item.test_series_detail.title}
                      </div>
                      <div className="mt-1 font-mono text-xs text-[#171717]/75">
                        {item.test_series_detail.total_tests} CBT Tests
                      </div>
                    </div>
                    <Link
                      href={`/test-series/${item.test_series_detail.slug}`}
                      className="inline-flex w-fit items-center rounded-lg border-2 border-[#171717] bg-[#171717] px-3.5 py-1.5 text-xs font-bold text-[#ffe3c3] transition hover:border-[#b45309] hover:bg-[#b45309]"
                    >
                      Start Test →
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section
            data-dash-reveal
            className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]"
          >
            <h2 className="mb-3 text-xl font-black">Recent Payments</h2>
            {payments.length === 0 ? (
              <p className="text-sm text-[#171717]/75">No payment history yet.</p>
            ) : (
              <div
                className={`overflow-x-auto ${
                  payments.length > 5 ? "max-h-72 overflow-y-auto pr-1" : ""
                }`}
              >
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#171717]/20 text-xs uppercase">
                      <th className="whitespace-nowrap px-3 py-2">Test Series</th>
                      <th className="whitespace-nowrap px-3 py-2">Amount</th>
                      <th className="whitespace-nowrap px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((pay) => (
                      <tr key={pay.id} className="border-b border-[#171717]/10">
                        <td className="whitespace-nowrap px-3 py-2 font-semibold">{pay.test_series_title}</td>
                        <td className="whitespace-nowrap px-3 py-2">₹{pay.amount}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs uppercase">{pay.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 3: Real Performance Charts (Chart.js) */}
      {activeTab === "performance" && (
        <>
          {totalAttempts === 0 ? (
            <section
              data-dash-reveal
              className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-8 text-center shadow-[4px_4px_0px_#171717]"
            >
              <h2 className="text-xl font-black">No Test Attempts Yet</h2>
              <p className="mt-2 text-sm text-[#171717]/75">
                Once you complete a CBT test, your real score progression and
                subject-wise accuracy charts will appear here.
              </p>
            </section>
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <section
                data-dash-reveal
                className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]"
              >
                <h2 className="mb-4 text-xl font-black">Score Progression (%)</h2>
                <div className="h-64">
                  <Line data={trendChartData} options={chartOptions} />
                </div>
              </section>

              <section
                data-dash-reveal
                className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]"
              >
                <h2 className="mb-4 text-xl font-black">Subject-wise Accuracy (%)</h2>
                <div className="h-64">
                  <Bar data={subjectChartData} options={chartOptions} />
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}

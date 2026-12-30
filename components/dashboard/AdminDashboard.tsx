"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface PurchasedHistoryItem {
  id: number;
  user_email: string;
  username: string;
  test_series_title: string;
  amount: string;
  purchased_at: string;
  is_active: boolean;
}

interface StaffItem {
  id: number;
  username: string;
  email: string;
  phone_number: string;
  is_superuser: boolean;
  is_active: boolean;
}

interface StudentItem {
  id: number;
  username: string;
  email: string;
  phone_number: string;
  is_verified: boolean;
  is_active: boolean;
}

interface AdminOverviewData {
  total_profit: string;
  total_sales: number;
  purchased_history: PurchasedHistoryItem[];
  staff_list: StaffItem[];
  student_list: StudentItem[];
}

type AdminTab = "purchases" | "staff" | "students";

export default function AdminDashboard({ username }: { username: string }) {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>("purchases");

  useEffect(() => {
    fetch("/api/test-series/admin-overview/", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <div className="mb-2 font-mono text-xs font-bold uppercase text-[#b45309]">
          Superuser / Admin Control
        </div>
        <h2 className="text-2xl font-black">Admin Console — {username}</h2>
        <p className="mt-1 text-sm text-[#171717]/80">
          Full access to CBT tools, profits, purchase history, staff, and student
          records.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/dashboard/cbt/create"
            className="rounded-xl border-2 border-[#171717] bg-[#171717] px-4 py-2.5 text-sm font-bold text-[#ffe3c3] hover:bg-[#b45309] hover:border-[#b45309]"
          >
            + Create CBT
          </Link>
          <Link
            href="/dashboard/cbt/edit"
            className="rounded-xl border-2 border-[#171717] bg-transparent px-4 py-2.5 text-sm font-bold text-[#171717] hover:bg-[#171717]/10"
          >
            Edit CBT
          </Link>
          <a
            href="http://127.0.0.1:8000/dashboard/"
            target="_blank"
            rel="noreferrer"
            className="rounded-xl border-2 border-[#b45309] bg-[#b45309] px-4 py-2.5 text-sm font-bold text-white hover:opacity-90"
          >
            Open Django Database Dashboard
          </a>
        </div>
      </div>

      {/* Profit & Count Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Total Profit
          </div>
          <div className="mt-1 text-3xl font-black text-[#b45309]">
            ₹{data?.total_profit ?? "0.00"}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Test Series Sold
          </div>
          <div className="mt-1 text-3xl font-black text-[#171717]">
            {data?.total_sales ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Staff Members
          </div>
          <div className="mt-1 text-3xl font-black text-[#171717]">
            {data?.staff_list.length ?? 0}
          </div>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717]">
          <div className="font-mono text-xs font-bold uppercase text-[#171717]/70">
            Students
          </div>
          <div className="mt-1 text-3xl font-black text-[#171717]">
            {data?.student_list.length ?? 0}
          </div>
        </div>
      </div>

      {/* Admin Tabs (horizontal scroll on mobile) */}
      <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap">
        {(
          [
            { key: "purchases", label: "Purchased History" },
            { key: "staff", label: "Staff List" },
            { key: "students", label: "Student List" },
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

      <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        {loading ? (
          <p className="text-sm text-[#171717]/75">Loading admin data...</p>
        ) : activeTab === "purchases" ? (
          <>
            <h3 className="mb-4 text-xl font-black">Purchased History</h3>
            {data?.purchased_history.length ? (
              <div
                className={`overflow-x-auto ${
                  data.purchased_history.length > 5 ? "max-h-72 overflow-y-auto pr-1" : ""
                }`}
              >
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#171717]/20 text-xs uppercase">
                      <th className="whitespace-nowrap px-3 py-2">Student</th>
                      <th className="whitespace-nowrap px-3 py-2">Test Series</th>
                      <th className="whitespace-nowrap px-3 py-2">Amount</th>
                      <th className="whitespace-nowrap px-3 py-2">Date</th>
                      <th className="whitespace-nowrap px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.purchased_history.map((item) => (
                      <tr key={item.id} className="border-b border-[#171717]/10">
                        <td className="whitespace-nowrap px-3 py-2 font-semibold">{item.user_email}</td>
                        <td className="whitespace-nowrap px-3 py-2">{item.test_series_title}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-bold text-[#b45309]">₹{item.amount}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                          {new Date(item.purchased_at).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                          {item.is_active ? "Active" : "Revoked"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#171717]/75">No purchases recorded yet.</p>
            )}
          </>
        ) : activeTab === "staff" ? (
          <>
            <h3 className="mb-4 text-xl font-black">Staff List</h3>
            {data?.staff_list.length ? (
              <div
                className={`overflow-x-auto ${
                  data.staff_list.length > 5 ? "max-h-72 overflow-y-auto pr-1" : ""
                }`}
              >
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#171717]/20 text-xs uppercase">
                      <th className="whitespace-nowrap px-3 py-2">Username</th>
                      <th className="whitespace-nowrap px-3 py-2">Email</th>
                      <th className="whitespace-nowrap px-3 py-2">Phone</th>
                      <th className="whitespace-nowrap px-3 py-2">Role</th>
                      <th className="whitespace-nowrap px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.staff_list.map((s) => (
                      <tr key={s.id} className="border-b border-[#171717]/10">
                        <td className="whitespace-nowrap px-3 py-2 font-semibold">{s.username}</td>
                        <td className="whitespace-nowrap px-3 py-2">{s.email}</td>
                        <td className="whitespace-nowrap px-3 py-2">{s.phone_number || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                          {s.is_superuser ? "Superuser" : "Staff"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                          {s.is_active ? "Active" : "Disabled"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#171717]/75">No staff members found.</p>
            )}
          </>
        ) : (
          <>
            <h3 className="mb-4 text-xl font-black">Student List</h3>
            {data?.student_list.length ? (
              <div
                className={`overflow-x-auto ${
                  data.student_list.length > 5 ? "max-h-72 overflow-y-auto pr-1" : ""
                }`}
              >
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#171717]/20 text-xs uppercase">
                      <th className="whitespace-nowrap px-3 py-2">Username</th>
                      <th className="whitespace-nowrap px-3 py-2">Email</th>
                      <th className="whitespace-nowrap px-3 py-2">Phone</th>
                      <th className="whitespace-nowrap px-3 py-2">Verified</th>
                      <th className="whitespace-nowrap px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.student_list.map((st) => (
                      <tr key={st.id} className="border-b border-[#171717]/10">
                        <td className="whitespace-nowrap px-3 py-2 font-semibold">{st.username}</td>
                        <td className="whitespace-nowrap px-3 py-2">{st.email}</td>
                        <td className="whitespace-nowrap px-3 py-2">{st.phone_number || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                          {st.is_verified ? "Yes" : "No"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">
                          {st.is_active ? "Active" : "Disabled"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-[#171717]/75">No students found.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}

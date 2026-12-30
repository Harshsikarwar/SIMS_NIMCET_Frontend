"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ManagedCBT {
  id: number;
  title: string;
  slug: string;
  access_type: "free" | "series" | "paid";
  test_series_title: string | null;
  duration_minutes: number;
  total_marks: string;
  question_count: number;
  is_published: boolean;
}

export default function CBTManageList() {
  const router = useRouter();
  const [tests, setTests] = useState<ManagedCBT[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadTests = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/test-series/manage/tests/", {
        credentials: "include",
      });
      if (res.status === 401) {
        router.push("/auth/login");
        return;
      }
      if (!res.ok) {
        throw new Error("Staff or admin access required to manage CBT tests.");
      }
      const data = await res.json();
      setTests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CBT tests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadTests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (test: ManagedCBT) => {
    const confirmed = window.confirm(
      `Delete "${test.title}"? This will also delete its questions.`
    );
    if (!confirmed) return;

    setDeletingId(test.id);
    setError("");
    try {
      const res = await fetch(`/api/test-series/manage/tests/${test.id}/`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Could not delete CBT test.");
      }
      setTests((prev) => prev.filter((t) => t.id !== test.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#ffe3c3] px-4 py-8 text-[#171717] sm:px-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-md bg-[#171717] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#ffe3c3]">
              CBT Manager
            </span>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Manage CBT Tests
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/cbt/create"
              className="rounded-xl border-2 border-[#171717] bg-[#171717] px-4 py-2 text-sm font-bold text-[#ffe3c3] hover:bg-[#b45309] hover:border-[#b45309]"
            >
              + Create CBT
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border-2 border-[#171717] bg-[#fff3e4] px-4 py-2 text-sm font-bold hover:bg-[#171717]/10"
            >
              ← Dashboard
            </Link>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border-2 border-red-700 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">
            {error}
          </div>
        )}

        <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717] sm:p-6">
          {loading ? (
            <p className="font-mono text-sm text-[#171717]/75">
              Loading CBT tests...
            </p>
          ) : tests.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-[#171717]/75">
                No CBT tests created yet.
              </p>
              <Link
                href="/dashboard/cbt/create"
                className="mt-4 inline-block rounded-xl border-2 border-[#171717] bg-[#171717] px-5 py-2.5 text-sm font-bold text-[#ffe3c3]"
              >
                + Create Your First CBT
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[#171717]/20 font-mono text-xs uppercase">
                    <th className="px-3 py-2.5">Title</th>
                    <th className="px-3 py-2.5">Series</th>
                    <th className="px-3 py-2.5">Access</th>
                    <th className="px-3 py-2.5">Duration</th>
                    <th className="px-3 py-2.5">Questions</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((test) => (
                    <tr
                      key={test.id}
                      className="border-b border-[#171717]/15 last:border-b-0"
                    >
                      <td className="px-3 py-3">
                        <div className="font-bold">{test.title}</div>
                        <div className="font-mono text-[11px] text-[#171717]/65">
                          {test.slug}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        {test.test_series_title || "—"}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs uppercase">
                        {test.access_type}
                      </td>
                      <td className="px-3 py-3 font-mono text-xs">
                        {test.duration_minutes} min
                      </td>
                      <td className="px-3 py-3 font-mono text-xs">
                        {test.question_count}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold ${
                            test.is_published
                              ? "border-emerald-700 bg-emerald-100 text-emerald-950"
                              : "border-[#171717]/40 bg-[#ffe3c3] text-[#171717]"
                          }`}
                        >
                          {test.is_published ? "Published" : "Draft"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/cbt/${test.id}/edit`}
                            className="rounded-lg border-2 border-[#171717] px-3 py-1 text-xs font-bold hover:bg-[#171717]/10"
                          >
                            Edit
                          </Link>
                          <Link
                            href={`/cbt/${test.slug}`}
                            className="rounded-lg border-2 border-[#b45309] px-3 py-1 text-xs font-bold text-[#b45309] hover:bg-[#b45309]/10"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === test.id}
                            onClick={() => handleDelete(test)}
                            className="cursor-pointer rounded-lg border-2 border-red-700 bg-red-700 px-3 py-1 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50"
                          >
                            {deletingId === test.id ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

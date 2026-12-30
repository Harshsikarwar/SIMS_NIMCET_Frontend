"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface StudentItem {
  id: number;
  username: string;
  email: string;
  phone_number: string;
  is_verified: boolean;
  is_active: boolean;
}

export default function StaffDashboard({ username }: { username: string }) {
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/test-series/staff-students/", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.student_list) {
          setStudents(json.student_list);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <div className="mb-2 font-mono text-xs font-bold uppercase text-[#b45309]">
          Faculty / Staff Workspace
        </div>
        <h2 className="text-2xl font-black">Welcome, {username}</h2>
        <p className="mt-1 text-sm text-[#171717]/80">
          Manage Computer Based Tests (CBT) and review student records.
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
        </div>
      </div>

      <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-black">Student List</h3>
          <span className="rounded-md bg-[#171717] px-2.5 py-1 font-mono text-xs font-bold text-[#ffe3c3]">
            {students.length} Students
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-[#171717]/75">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="text-sm text-[#171717]/75">No students found.</p>
        ) : (
          <div
            className={`overflow-x-auto ${
              students.length > 5 ? "max-h-72 overflow-y-auto pr-1" : ""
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
                {students.map((st) => (
                  <tr key={st.id} className="border-b border-[#171717]/10">
                    <td className="whitespace-nowrap px-3 py-2 font-semibold">
                      {st.username}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{st.email}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {st.phone_number || "—"}
                    </td>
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
        )}
      </section>
    </div>
  );
}

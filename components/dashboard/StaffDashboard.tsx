"use client";

import Link from "next/link";

export default function StaffDashboard({ username }: { username: string }) {
  return (
    <div className="space-y-8">
      <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <div className="mb-2 font-mono text-xs font-bold uppercase text-[#b45309]">
          Faculty / Staff Workspace
        </div>
        <h2 className="text-2xl font-black">Welcome, {username}</h2>
        <p className="mt-1 text-sm text-[#171717]/80">
          Manage Computer Based Tests (CBT) and review student performance.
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

      <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <h3 className="mb-2 text-lg font-black">Student Performance</h3>
        <p className="text-sm text-[#171717]/75">
          Student CBT attempt analytics and scorecards will appear here once CBT
          exams are published.
        </p>
      </div>
    </div>
  );
}

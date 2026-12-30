"use client";

import Link from "next/link";

export default function AdminDashboard({ username }: { username: string }) {
  return (
    <div className="space-y-8">
      <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
        <div className="mb-2 font-mono text-xs font-bold uppercase text-[#b45309]">
          Superuser / Admin Control
        </div>
        <h2 className="text-2xl font-black">Admin Console — {username}</h2>
        <p className="mt-1 text-sm text-[#171717]/80">
          Full access to CBT tools, test series sales, revenue, and staff
          management.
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
          <h3 className="mb-1 text-lg font-black">Sales &amp; Profit</h3>
          <p className="text-sm text-[#171717]/75">
            Track total test series sold and revenue in the Django Database
            Dashboard.
          </p>
        </div>
        <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-6 shadow-[4px_4px_0px_#171717]">
          <h3 className="mb-1 text-lg font-black">Staff &amp; Role Management</h3>
          <p className="text-sm text-[#171717]/75">
            Assign or revoke staff access from the Django Database Dashboard
            Users panel.
          </p>
        </div>
      </div>
    </div>
  );
}

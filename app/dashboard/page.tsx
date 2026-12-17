import type { Metadata } from "next";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = {
  title: "Dashboard | SIMS Raipur",
  description: "Role-based dashboard for SIMS Raipur students, staff, and admins.",
};

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#ffe3c3] px-4 py-10 text-[#171717] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <DashboardShell />
      </div>
    </main>
  );
}

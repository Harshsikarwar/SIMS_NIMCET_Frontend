"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import StudentDashboard from "./StudentDashboard";
import StaffDashboard from "./StaffDashboard";
import AdminDashboard from "./AdminDashboard";

interface AuthUser {
  id: number;
  username: string;
  email: string;
  role?: "student" | "staff" | "admin";
  is_staff?: boolean;
  is_superuser?: boolean;
}

export default function DashboardShell() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/user/", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/auth/login");
          return;
        }
        const data: AuthUser = await res.json();
        setUser(data);
      })
      .catch(() => router.replace("/auth/login"))
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-8 font-mono text-sm">
        Loading dashboard...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const isAdmin = user.role === "admin" || Boolean(user.is_superuser);
  const isStaff = user.role === "staff" || Boolean(user.is_staff);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-block rounded-md bg-[#171717] px-3 py-1 font-mono text-xs font-bold uppercase text-[#ffe3c3]">
            {isAdmin ? "Admin" : isStaff ? "Staff" : "Student"} Dashboard
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            SIMS Raipur Dashboard
          </h1>
        </div>
      </header>

      {isAdmin ? (
        <AdminDashboard username={user.username} />
      ) : isStaff ? (
        <StaffDashboard username={user.username} />
      ) : (
        <StudentDashboard username={user.username} />
      )}
    </div>
  );
}

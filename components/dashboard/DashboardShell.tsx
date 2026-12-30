"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import StudentDashboard from "./StudentDashboard";
import StaffDashboard from "./StaffDashboard";
import AdminDashboard from "./AdminDashboard";

export interface AuthUser {
  id: number;
  username: string;
  first_name?: string;
  last_name?: string;
  email: string;
  phone_number?: string;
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
        const data = await res.json();
        const resolved: AuthUser = data?.user || data;
        setUser(resolved);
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
  const displayName =
    [user.first_name, user.last_name].filter(Boolean).join(" ").trim() ||
    user.username;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-block rounded-md bg-[#171717] px-3 py-1 font-mono text-xs font-bold uppercase text-[#ffe3c3]">
            {isAdmin ? "Admin" : isStaff ? "Staff" : "Student"} Dashboard
          </span>
          <h1 className="mt-2 text-3xl font-black tracking-tight">
            Welcome, <span className="text-[#b45309]">{displayName}</span>
          </h1>
        </div>
      </header>

      {isAdmin ? (
        <AdminDashboard username={displayName} />
      ) : isStaff ? (
        <StaffDashboard username={displayName} />
      ) : (
        <StudentDashboard user={user} onUserUpdated={setUser} />
      )}
    </div>
  );
}

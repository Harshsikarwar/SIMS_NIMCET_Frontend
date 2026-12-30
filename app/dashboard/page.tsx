import type { Metadata } from "next";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = {
  title: "Dashboard | SIMS Raipur",
  description: "Role-based dashboard for SIMS Raipur students, staff, and admins.",
};

const BG_SYMBOLS: Array<{ s: string; x: number; y: number; size: number; code?: boolean }> = [
  { s: "π", x: 6, y: 14, size: 34 },
  { s: "∑", x: 88, y: 20, size: 32 },
  { s: "#include", x: 62, y: 8, size: 13, code: true },
  { s: "printf()", x: 5, y: 46, size: 13, code: true },
  { s: "∫", x: 91, y: 54, size: 36 },
  { s: "{ }", x: 10, y: 74, size: 22, code: true },
  { s: "√x", x: 80, y: 78, size: 28 },
  { s: "i++", x: 46, y: 90, size: 15, code: true },
  { s: "θ", x: 28, y: 30, size: 28 },
];

export default function DashboardPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#ffe3c3] px-4 py-10 text-[#171717] sm:px-6 lg:px-8">
      {/* Decorative Math & C Language background layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 select-none overflow-hidden"
      >
        {BG_SYMBOLS.map((item) => (
          <span
            key={item.s}
            className={`absolute font-bold text-[#171717]/[0.07] ${
              item.code ? "font-mono" : "font-serif"
            }`}
            style={{
              left: `${item.x}%`,
              top: `${item.y}%`,
              fontSize: `${item.size}px`,
            }}
          >
            {item.s}
          </span>
        ))}
      </div>

      <div className="relative z-10 mx-auto max-w-6xl">
        <DashboardShell />
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";

interface CBTIntroProps {
  slug: string;
  loading: boolean;
  error: string;
  onStart: () => void;
}

const FLOATERS = [
  { s: "π", left: "6%", top: "20%", size: "2.8rem", delay: "0s" },
  { s: "∑", left: "88%", top: "24%", size: "2.6rem", delay: "-1.5s" },
  { s: "∫", left: "9%", top: "74%", size: "3rem", delay: "-3s" },
  { s: "√x", left: "85%", top: "72%", size: "2.3rem", delay: "-2s" },
];

export default function CBTIntro({
  slug,
  loading,
  error,
  onStart,
}: CBTIntroProps) {
  return (
    <main className="cbt-page px-4 py-14 sm:px-6">
      {FLOATERS.map((f) => (
        <span
          key={f.s}
          aria-hidden="true"
          className="cbt-floater"
          style={{
            left: f.left,
            top: f.top,
            fontSize: f.size,
            animationDelay: f.delay,
          }}
        >
          {f.s}
        </span>
      ))}

      <div className="cbt-window relative z-10 mx-auto max-w-2xl">
        <div className="cbt-window-bar">
          <div className="cbt-window-dots" aria-hidden="true">
            <span className="cbt-dot cbt-dot--r" />
            <span className="cbt-dot cbt-dot--y" />
            <span className="cbt-dot cbt-dot--g" />
          </div>
          <span className="cbt-prompt-path">
            <strong>sims@nimcet</strong>:~/cbt/{slug}
            <span className="cbt-cursor" aria-hidden="true" />
          </span>
          <span className="hidden sm:inline text-[11px] opacity-70">bash</span>
        </div>

        <div className="cbt-window-body">
          <p className="font-mono text-xs font-bold text-[var(--cbt-accent)]">
            $ run --mode=cbt --exam={slug}
          </p>

          <h1 className="mt-3 text-3xl font-black tracking-tight text-[var(--cbt-ink)]">
            Ready to start your{" "}
            <span className="text-[var(--cbt-accent)]">mock test?</span>
          </h1>

          <p className="mt-2 text-sm text-[var(--cbt-muted)]">
            Read the quick instructions below before launching your timed session.
          </p>

          <ul className="mt-6 space-y-2.5 rounded-xl border-2 border-[var(--cbt-border)] bg-[var(--cbt-opt-bg)] p-5 text-sm leading-relaxed text-[var(--cbt-ink)] list-disc pl-9">
            <li>Questions are grouped by Mathematics, Analytical, Computer, and English.</li>
            <li>Negative marking applies (25% of each question&apos;s marks).</li>
            <li>Your answers save automatically whenever you click an option.</li>
            <li>Keyboard shortcuts: press <strong>A–D</strong> to answer, <strong>← / →</strong> to navigate.</li>
            <li>The test auto-submits when the countdown reaches <strong>00:00</strong>.</li>
          </ul>

          {error && <div className="cbt-alert-err mt-5">{error}</div>}

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onStart}
              disabled={loading}
              className="cbt-btn"
            >
              {loading ? "Starting..." : "Start CBT Test →"}
            </button>
            <Link href="/test-series" className="cbt-btn cbt-btn--secondary">
              Back to Test Series
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

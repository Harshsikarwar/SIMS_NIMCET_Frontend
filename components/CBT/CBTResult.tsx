"use client";

import Link from "next/link";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
import { AnswerState, ResultPayload, SECTION_LABELS } from "./types";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

interface CBTResultProps {
  result: ResultPayload;
  isDark: boolean;
  onBackToIntro: () => void;
}

export default function CBTResult({
  result,
  isDark,
  onBackToIntro,
}: CBTResultProps) {
  const sectionKeys = Object.keys(result.section_summary);
  const chartData = {
    labels: sectionKeys.map((k) => SECTION_LABELS[k] || k),
    datasets: [
      {
        label: "Accuracy (%)",
        data: sectionKeys.map((k) => result.section_summary[k].accuracy),
        backgroundColor: isDark
          ? ["#fbbf24", "#f59e0b", "#34d399", "#fb923c"]
          : ["#b45309", "#171717", "#059669", "#d97706"],
        borderColor: isDark ? "#ffe3c3" : "#171717",
        borderWidth: 2,
        borderRadius: 6,
      },
    ],
  };

  const tickColor = isDark ? "#ffe3c3" : "#171717";
  const gridColor = isDark ? "rgba(255,227,195,0.12)" : "rgba(23,23,23,0.12)";

  const answersMap: Record<number, AnswerState> = {};
  for (const a of result.answers) {
    answersMap[a.question] = a;
  }

  return (
    <main className="cbt-page px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Scorecard Window */}
        <div className="cbt-window">
          <div className="cbt-window-bar">
            <div className="cbt-window-dots" aria-hidden="true">
              <span className="cbt-dot cbt-dot--r" />
              <span className="cbt-dot cbt-dot--y" />
              <span className="cbt-dot cbt-dot--g" />
            </div>
            <span className="cbt-prompt-path">
              <strong>result</strong> ~/cbt/{result.test_slug}
              <span className="cbt-cursor" aria-hidden="true" />
            </span>
            <span className="font-mono text-[11px] text-[#34d399]">DONE</span>
          </div>

          <div className="cbt-window-body">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="cbt-badge cbt-badge--ok">Test Completed</span>
                <h1 className="mt-3 text-2xl font-black tracking-tight text-[var(--cbt-ink)] sm:text-3xl">
                  {result.test_title}
                </h1>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onBackToIntro}
                  className="cbt-btn cbt-btn--secondary"
                >
                  Retake Test
                </button>
                <Link href="/test-series" className="cbt-btn">
                  All Test Series
                </Link>
              </div>
            </div>

            <div className="cbt-stats-slider">
              <div className="cbt-stat cbt-stat--score" style={{ animationDelay: "40ms" }}>
                <p className="font-mono text-xs font-bold uppercase opacity-80">Score</p>
                <p className="mt-1 text-2xl font-black">
                  {result.score} / {result.total_marks}
                </p>
              </div>
              <div className="cbt-stat cbt-stat--correct" style={{ animationDelay: "100ms" }}>
                <p className="font-mono text-xs font-bold uppercase opacity-80">Correct</p>
                <p className="mt-1 text-2xl font-black">{result.correct}</p>
              </div>
              <div className="cbt-stat cbt-stat--wrong" style={{ animationDelay: "160ms" }}>
                <p className="font-mono text-xs font-bold uppercase opacity-80">Wrong</p>
                <p className="mt-1 text-2xl font-black">{result.wrong}</p>
              </div>
              <div className="cbt-stat cbt-stat--skip" style={{ animationDelay: "220ms" }}>
                <p className="font-mono text-xs font-bold uppercase opacity-80">Unattempted</p>
                <p className="mt-1 text-2xl font-black">{result.unattempted}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Section-wise Accuracy Chart */}
        <div className="cbt-window" style={{ animationDelay: "120ms" }}>
          <div className="cbt-window-bar">
            <span className="cbt-prompt-path">
              <strong>analytics</strong> --section-accuracy
            </span>
          </div>
          <div className="cbt-window-body">
            <h2 className="text-lg font-extrabold text-[var(--cbt-ink)]">
              Section-wise Accuracy (%)
            </h2>
            <div className="mt-4 h-64">
              <Bar
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: {
                      ticks: { color: tickColor, font: { weight: "bold" } },
                      grid: { color: gridColor },
                    },
                    y: {
                      beginAtZero: true,
                      max: 100,
                      ticks: { color: tickColor },
                      grid: { color: gridColor },
                    },
                  },
                }}
              />
            </div>
          </div>
        </div>

        {/* Answer Review */}
        <div className="cbt-window" style={{ animationDelay: "180ms" }}>
          <div className="cbt-window-bar">
            <span className="cbt-prompt-path">
              <strong>review</strong> --explanations ({result.questions.length})
            </span>
          </div>
          <div className="cbt-window-body">
            <h2 className="text-lg font-extrabold text-[var(--cbt-ink)]">
              Answer Review &amp; Explanations
            </h2>
            <div className="mt-4 space-y-4">
              {result.questions.map((q, idx) => {
                const a = answersMap[q.id];
                const selected = a?.selected_option || null;
                return (
                  <div key={q.id} className="cbt-review-item">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[var(--cbt-muted)]">
                      <span>
                        Q{idx + 1} · {SECTION_LABELS[q.section] || q.section}
                      </span>
                      <span
                        className={
                          !selected
                            ? "font-bold text-[var(--cbt-muted)]"
                            : a?.is_correct
                            ? "font-bold text-[var(--cbt-ok-ink)]"
                            : "font-bold text-[var(--cbt-err-ink)]"
                        }
                      >
                        {!selected
                          ? "Unattempted"
                          : a?.is_correct
                          ? `Correct (+${a.marks_awarded})`
                          : `Wrong (${a?.marks_awarded})`}
                      </span>
                    </div>
                    <p className="mt-2 font-bold text-[var(--cbt-ink)]">
                      {q.question_text}
                    </p>
                    <p className="mt-2 text-sm text-[var(--cbt-ink)]">
                      Your answer: <strong>{selected || "None"}</strong> · Correct answer:{" "}
                      <strong className="text-[var(--cbt-ok-ink)]">
                        {q.correct_option}
                      </strong>
                    </p>
                    {q.explanation && (
                      <p className="mt-1.5 text-sm text-[var(--cbt-muted)]">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

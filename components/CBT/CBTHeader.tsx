"use client";

import { formatTime } from "./types";

interface CBTHeaderProps {
  title: string;
  slug: string;
  answeredCount: number;
  totalCount: number;
  secondsLeft: number;
  submitting: boolean;
  onSubmit: () => void;
  onQuit: () => void;
}

export default function CBTHeader({
  title,
  slug,
  answeredCount,
  totalCount,
  secondsLeft,
  submitting,
  onSubmit,
  onQuit,
}: CBTHeaderProps) {
  const progressPct = totalCount ? Math.round((answeredCount / totalCount) * 100) : 0;

  return (
    <header className="cbt-header">
      <div className="cbt-header-inner">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="cbt-window-dots cbt-header-dots" aria-hidden="true">
            <span className="cbt-dot cbt-dot--r" />
            <span className="cbt-dot cbt-dot--y" />
            <span className="cbt-dot cbt-dot--g" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="cbt-header-prompt truncate">
              sims@nimcet:~/cbt/{slug}
              <span className="cbt-cursor" aria-hidden="true" />
            </p>
            <h1 className="cbt-header-title truncate">{title}</h1>
          </div>
        </div>

        <div className="cbt-header-actions">
          <div className="hidden md:flex items-center gap-2">
            <div className="cbt-progress-track">
              <div
                className="cbt-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-bold text-[#ffe3c3]/80">
              {answeredCount}/{totalCount}
            </span>
          </div>

          <span
            className={`cbt-timer ${secondsLeft <= 60 ? "cbt-timer--danger" : ""}`}
            aria-label="Time remaining"
          >
            {formatTime(secondsLeft)}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onQuit}
              disabled={submitting}
              className="cbt-btn cbt-btn--quit"
            >
              Quit
            </button>

            <button
              type="button"
              onClick={onSubmit}
              disabled={submitting}
              className="cbt-btn cbt-btn--submit"
            >
              {submitting ? "Submitting..." : "Submit Test"}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

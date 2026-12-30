"use client";

import { AnswerState, Question } from "./types";

interface CBTPaletteProps {
  questions: Question[];
  answers: Record<number, AnswerState>;
  currentIndex: number;
  onJump: (index: number) => void;
}

export default function CBTPalette({
  questions,
  answers,
  currentIndex,
  onJump,
}: CBTPaletteProps) {
  let answeredCount = 0;
  let markedCount = 0;
  for (const q of questions) {
    const a = answers[q.id];
    if (a?.is_marked_for_review) markedCount++;
    else if (a?.selected_option) answeredCount++;
  }
  const pendingCount = questions.length - answeredCount - markedCount;

  return (
    <aside className="cbt-window h-fit w-full min-w-0 lg:sticky lg:top-24">
      <div className="cbt-window-bar">
        <span className="cbt-prompt-path">
          <strong>palette</strong> ({questions.length})
        </span>
        <span className="font-mono text-[11px] opacity-70">nav</span>
      </div>

      <div className="p-4 sm:p-5">
        <div className="cbt-palette-grid">
          {questions.map((q, idx) => {
            const a = answers[q.id];
            const isCurrent = idx === currentIndex;
            let cls = "cbt-palette-btn";
            if (a?.is_marked_for_review) cls += " cbt-palette-btn--marked";
            else if (a?.selected_option) cls += " cbt-palette-btn--answered";
            if (isCurrent) cls += " cbt-palette-btn--current";
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onJump(idx)}
                className={cls}
                aria-label={`Jump to question ${idx + 1}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="mt-5 space-y-2 border-t border-[var(--cbt-border)]/20 pt-4 font-mono text-xs text-[var(--cbt-muted)]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border border-[var(--cbt-border)] bg-[var(--cbt-ok-solid)]" />
              Answered
            </span>
            <strong>{answeredCount}</strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border border-[var(--cbt-warn-solid)] bg-[var(--cbt-warn-bg)]" />
              Review
            </span>
            <strong>{markedCount}</strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <span className="h-3 w-3 rounded border border-[var(--cbt-border)] bg-[var(--cbt-opt-bg)]" />
              Pending
            </span>
            <strong>{pendingCount}</strong>
          </div>
        </div>
      </div>
    </aside>
  );
}

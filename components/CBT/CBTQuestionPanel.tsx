"use client";

import { useEffect, useRef } from "react";
import {
  AnswerState,
  getOptionText,
  OptionKey,
  Question,
  SECTION_LABELS,
} from "./types";

interface CBTQuestionPanelProps {
  slug: string;
  sections: string[];
  activeSection: string;
  onSelectSection: (section: string) => void;
  question: Question | null;
  answer?: AnswerState;
  currentIndex: number;
  totalVisible: number;
  error: string;
  onSaveAnswer: (
    questionId: number,
    selectedOption: OptionKey | null,
    isMarked: boolean
  ) => void;
  onPrev: () => void;
  onNext: () => void;
}

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export default function CBTQuestionPanel({
  slug,
  sections,
  activeSection,
  onSelectSection,
  question,
  answer,
  currentIndex,
  totalVisible,
  error,
  onSaveAnswer,
  onPrev,
  onNext,
}: CBTQuestionPanelProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Smoothly scroll back to the question card when moving between questions
  useEffect(() => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.top < 76) {
      cardRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [question?.id]);

  // Keyboard shortcuts: A-D to choose option, ArrowLeft/Right to navigate
  useEffect(() => {
    if (!question) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) {
        return;
      }
      const key = e.key.toUpperCase();
      if (OPTION_KEYS.includes(key as OptionKey)) {
        onSaveAnswer(
          question.id,
          key as OptionKey,
          answer?.is_marked_for_review || false
        );
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        onPrev();
      } else if (e.key === "ArrowRight" && currentIndex < totalVisible - 1) {
        onNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [question, answer?.is_marked_for_review, currentIndex, totalVisible, onSaveAnswer, onPrev, onNext]);

  return (
    <section className="min-w-0 w-full space-y-4 lg:col-span-3">
      {/* Section Tabs */}
      <div className="cbt-tabs" role="tablist" aria-label="Exam sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === "all"}
          onClick={() => onSelectSection("all")}
          className={`cbt-tab ${activeSection === "all" ? "cbt-tab--active" : ""}`}
        >
          all/
        </button>
        {sections.map((sec) => (
          <button
            key={sec}
            type="button"
            role="tab"
            aria-selected={activeSection === sec}
            onClick={() => onSelectSection(sec)}
            className={`cbt-tab ${activeSection === sec ? "cbt-tab--active" : ""}`}
          >
            {SECTION_LABELS[sec] || sec}
          </button>
        ))}
      </div>

      {error && <div className="cbt-alert-err">{error}</div>}

      {question && (
        <div ref={cardRef} className="cbt-window scroll-mt-24">
          <div className="cbt-window-bar">
            <div className="cbt-window-dots" aria-hidden="true">
              <span className="cbt-dot cbt-dot--r" />
              <span className="cbt-dot cbt-dot--y" />
              <span className="cbt-dot cbt-dot--g" />
            </div>
            <span className="cbt-prompt-path min-w-0 flex-1">
              <strong>question</strong> {currentIndex + 1} of {totalVisible} ·{" "}
              {slug}
            </span>
            <span className="shrink-0 font-mono text-[11px] font-bold text-[#34d399]">
              +{question.marks} / -{question.negative_marks}
            </span>
          </div>

          <div key={question.id} className="cbt-window-body cbt-question-animate">
            <div className="cbt-q-meta">
              <span className="cbt-badge">
                {SECTION_LABELS[question.section] || question.section}
              </span>
              {answer?.is_marked_for_review && (
                <span className="font-mono text-xs font-bold text-[var(--cbt-warn-ink)]">
                  ★ Marked for review
                </span>
              )}
            </div>

            <h2 className="cbt-q-text">
              <span className="cbt-q-prefix">Q{currentIndex + 1}.</span>
              {question.question_text}
            </h2>

            <div className="mt-6 space-y-3">
              {OPTION_KEYS.map((key) => {
                const isSelected = answer?.selected_option === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      onSaveAnswer(
                        question.id,
                        key,
                        answer?.is_marked_for_review || false
                      )
                    }
                    className={`cbt-option ${
                      isSelected ? "cbt-option--selected" : ""
                    }`}
                  >
                    <span className="cbt-option-key">{key}</span>
                    <span>{getOptionText(question, key)}</span>
                  </button>
                );
              })}
            </div>

            <p className="cbt-kbd-hint">
              Tip: Press A, B, C, or D to pick an option · Use ← / → arrow keys to move.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cbt-border)]/20 pt-5">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSaveAnswer(question.id, null, false)}
                  className="cbt-btn cbt-btn--secondary"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSaveAnswer(
                      question.id,
                      answer?.selected_option || null,
                      !(answer?.is_marked_for_review || false)
                    )
                  }
                  className={`cbt-btn ${
                    answer?.is_marked_for_review
                      ? "cbt-btn--warn"
                      : "cbt-btn--secondary"
                  }`}
                >
                  {answer?.is_marked_for_review
                    ? "Unmark Review"
                    : "Mark for Review"}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={onPrev}
                  className="cbt-btn cbt-btn--secondary"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= totalVisible - 1}
                  onClick={onNext}
                  className="cbt-btn"
                >
                  Next →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

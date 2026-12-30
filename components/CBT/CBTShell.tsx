"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import CBTIntro from "./CBTIntro";
import CBTHeader from "./CBTHeader";
import CBTQuestionPanel from "./CBTQuestionPanel";
import CBTPalette from "./CBTPalette";
import CBTResult from "./CBTResult";
import { AnswerState, OptionKey, ResultPayload, SessionPayload } from "./types";
import "./CBT.css";

interface CBTShellProps {
  slug: string;
}

export default function CBTShell({ slug }: CBTShellProps) {
  const router = useRouter();

  const [phase, setPhase] = useState<"intro" | "exam" | "result">("intro");
  const [showQuitModal, setShowQuitModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isDark, setIsDark] = useState(false);

  const [session, setSession] = useState<SessionPayload | null>(null);
  const [answers, setAnswers] = useState<Record<number, AnswerState>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeSection, setActiveSection] = useState("all");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<ResultPayload | null>(null);

  const autoSubmittedRef = useRef(false);

  // Track site light/dark theme for Chart.js colors
  useEffect(() => {
    const syncTheme = () => {
      setIsDark(document.documentElement.getAttribute("data-theme") === "dark");
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  // Hide global header & footer during active exam phase, and restore on quit/submit/unmount
  useEffect(() => {
    const isExam = phase === "exam";
    if (isExam) {
      document.documentElement.setAttribute("data-cbt-fullscreen", "true");
    } else {
      document.documentElement.removeAttribute("data-cbt-fullscreen");
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    }
    window.dispatchEvent(new Event("cbt-fullscreen-changed"));

    return () => {
      document.documentElement.removeAttribute("data-cbt-fullscreen");
      window.dispatchEvent(new Event("cbt-fullscreen-changed"));
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, [phase]);

  const loadResult = useCallback(async (sessionId: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/test-series/sessions/${sessionId}/result/`, {
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Unable to load results.");
      }
      setResult(data as ResultPayload);
      setPhase("result");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load results.");
    } finally {
      setLoading(false);
    }
  }, []);

  const startTest = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/test-series/tests/${slug}/start/`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push("/auth/login");
        return;
      }
      if (!res.ok) {
        if (data.session_id) {
          await loadResult(data.session_id);
          return;
        }
        throw new Error(data.detail || "Unable to start test.");
      }

      const payload = data as SessionPayload;
      const ansMap: Record<number, AnswerState> = {};
      for (const a of payload.answers) {
        ansMap[a.question] = a;
      }
      setSession(payload);
      setAnswers(ansMap);
      setCurrentIndex(0);
      setActiveSection("all");
      autoSubmittedRef.current = false;

      const remaining = Math.floor(
        (new Date(payload.expires_at).getTime() - Date.now()) / 1000
      );
      setSecondsLeft(Math.max(0, remaining));
      setPhase("exam");
      setShowQuitModal(false);
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start test.");
    } finally {
      setLoading(false);
    }
  }, [slug, router, loadResult]);

  const submitTest = useCallback(async () => {
    if (!session || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(
        `/api/test-series/sessions/${session.session_id}/submit/`,
        {
          method: "POST",
          credentials: "include",
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Failed to submit test.");
      }
      await loadResult(session.session_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }, [session, submitting, loadResult]);

  // Countdown timer with automatic submission at 00:00
  useEffect(() => {
    if (phase !== "exam") return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            void submitTest();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, submitTest]);

  const saveAnswer = useCallback(
    async (
      questionId: number,
      selectedOption: OptionKey | null,
      isMarked: boolean
    ) => {
      if (!session) return;
      setAnswers((prev) => ({
        ...prev,
        [questionId]: {
          question: questionId,
          selected_option: selectedOption,
          is_marked_for_review: isMarked,
        },
      }));

      try {
        const res = await fetch(
          `/api/test-series/sessions/${session.session_id}/answer/`,
          {
            method: "PATCH",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              question_id: questionId,
              selected_option: selectedOption,
              is_marked_for_review: isMarked,
            }),
          }
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setError(data.detail || "Could not save answer.");
        }
      } catch {
        setError("Network error while saving answer.");
      }
    },
    [session]
  );

  const sections = useMemo(() => {
    if (!session) return [];
    return Array.from(new Set(session.questions.map((q) => q.section)));
  }, [session]);

  const visibleQuestions = useMemo(() => {
    if (!session) return [];
    if (activeSection === "all") return session.questions;
    return session.questions.filter((q) => q.section === activeSection);
  }, [session, activeSection]);

  const answeredCount = useMemo(() => {
    if (!session) return 0;
    return session.questions.filter((q) => answers[q.id]?.selected_option).length;
  }, [session, answers]);

  const currentQuestion = visibleQuestions[currentIndex] || null;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  if (phase === "intro") {
    return (
      <CBTIntro
        slug={slug}
        loading={loading}
        error={error}
        onStart={startTest}
      />
    );
  }

  if (phase === "result" && result) {
    return (
      <CBTResult
        result={result}
        isDark={isDark}
        onBackToIntro={() => {
          setPhase("intro");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />
    );
  }

  return (
    <main className="cbt-page">
      <CBTHeader
        title={session?.test.title || "CBT Mock Test"}
        slug={slug}
        answeredCount={answeredCount}
        totalCount={session?.questions.length || 0}
        secondsLeft={secondsLeft}
        submitting={submitting}
        onSubmit={submitTest}
        onQuit={() => setShowQuitModal(true)}
      />

      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-3 py-5 sm:px-6 lg:grid-cols-4 lg:gap-6">
        <CBTQuestionPanel
          slug={slug}
          sections={sections}
          activeSection={activeSection}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            setCurrentIndex(0);
          }}
          question={currentQuestion}
          answer={currentAnswer}
          currentIndex={currentIndex}
          totalVisible={visibleQuestions.length}
          error={error}
          onSaveAnswer={saveAnswer}
          onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          onNext={() =>
            setCurrentIndex((i) => Math.min(visibleQuestions.length - 1, i + 1))
          }
        />

        <CBTPalette
          questions={visibleQuestions}
          answers={answers}
          currentIndex={currentIndex}
          onJump={setCurrentIndex}
        />
      </div>

      {showQuitModal && (
        <div
          className="cbt-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cbt-quit-title"
          onClick={() => setShowQuitModal(false)}
        >
          <div
            className="cbt-window cbt-modal-box"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cbt-window-bar">
              <div className="cbt-window-dots" aria-hidden="true">
                <span className="cbt-dot cbt-dot--r" />
                <span className="cbt-dot cbt-dot--y" />
                <span className="cbt-dot cbt-dot--g" />
              </div>
              <span className="cbt-prompt-path">
                <strong>exit</strong> ~/cbt/{slug}
              </span>
            </div>
            <div className="p-6">
              <h2
                id="cbt-quit-title"
                className="text-xl font-black text-[var(--cbt-ink)]"
              >
                Quit this test?
              </h2>
              <p className="mt-2 text-sm text-[var(--cbt-muted)]">
                Your saved answers are preserved and the timer keeps running until
                the session expires. You can resume anytime before time runs out.
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowQuitModal(false)}
                  className="cbt-btn cbt-btn--secondary"
                >
                  Keep Going
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowQuitModal(false);
                    setPhase("intro");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="cbt-btn"
                  style={{ background: "#dc2626", color: "#ffffff" }}
                >
                  Quit Test
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

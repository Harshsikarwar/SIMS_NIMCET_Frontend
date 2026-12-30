"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import DocumentImportCard, { ExtractedQuestion } from "./DocumentImportCard";

interface TestSeriesOption {
  id: number;
  title: string;
}

interface QuestionDraft {
  id?: number;
  section: "maths" | "analytical" | "computer" | "english";
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: "A" | "B" | "C" | "D";
  marks: string;
  negative_marks: string;
  explanation: string;
}

const DEFAULT_MARKS: Record<QuestionDraft["section"], [string, string]> = {
  maths: ["12", "3"],
  analytical: ["6", "1.5"],
  computer: ["6", "1.5"],
  english: ["4", "1"],
};

function makeEmptyQuestion(
  section: QuestionDraft["section"] = "maths"
): QuestionDraft {
  const [marks, negative_marks] = DEFAULT_MARKS[section];
  return {
    section,
    question_text: "",
    option_a: "",
    option_b: "",
    option_c: "",
    option_d: "",
    correct_option: "A",
    marks,
    negative_marks,
    explanation: "",
  };
}

interface CBTFormProps {
  mode: "create" | "edit";
  testId?: number;
}

export default function CBTForm({ mode, testId }: CBTFormProps) {
  const router = useRouter();

  const [seriesOptions, setSeriesOptions] = useState<TestSeriesOption[]>([]);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [testSeries, setTestSeries] = useState<string>("");
  const [accessType, setAccessType] = useState<"free" | "series" | "paid">("free");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [maxAttempts, setMaxAttempts] = useState("0");
  const [isPublished, setIsPublished] = useState(true);
  const [questions, setQuestions] = useState<QuestionDraft[]>([
    makeEmptyQuestion("maths"),
  ]);

  useEffect(() => {
    fetch("/api/test-series/", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data)) {
          setSeriesOptions(data.map((s) => ({ id: s.id, title: s.title })));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !testId) return;

    fetch(`/api/test-series/manage/tests/${testId}/`, {
      credentials: "include",
    })
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          throw new Error("Staff or admin access required.");
        }
        if (!res.ok) {
          throw new Error("Could not load CBT test.");
        }
        return res.json();
      })
      .then((data) => {
        setTitle(data.title || "");
        setDescription(data.description || "");
        setTestSeries(data.test_series ? String(data.test_series) : "");
        setAccessType(data.access_type || "free");
        setDurationMinutes(String(data.duration_minutes ?? 60));
        setMaxAttempts(String(data.max_attempts ?? 0));
        setIsPublished(Boolean(data.is_published));
        if (Array.isArray(data.questions) && data.questions.length > 0) {
          setQuestions(
            data.questions.map((q: QuestionDraft) => ({
              id: q.id,
              section: q.section || "maths",
              question_text: q.question_text || "",
              option_a: q.option_a || "",
              option_b: q.option_b || "",
              option_c: q.option_c || "",
              option_d: q.option_d || "",
              correct_option: q.correct_option || "A",
              marks: String(q.marks ?? "12"),
              negative_marks: String(q.negative_marks ?? "3"),
              explanation: q.explanation || "",
            }))
          );
        } else {
          setQuestions([makeEmptyQuestion("maths")]);
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load CBT.");
      })
      .finally(() => setLoading(false));
  }, [mode, testId]);

  const updateQuestion = (
    idx: number,
    patch: Partial<QuestionDraft>
  ) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        const next = { ...q, ...patch };
        if (patch.section && patch.section !== q.section) {
          const [marks, neg] = DEFAULT_MARKS[patch.section];
          next.marks = marks;
          next.negative_marks = neg;
        }
        return next;
      })
    );
  };

  const addQuestion = () => {
    const lastSection = questions[questions.length - 1]?.section || "maths";
    setQuestions((prev) => [...prev, makeEmptyQuestion(lastSection)]);
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) =>
      prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)
    );
  };

  const handleDocumentExtracted = ({
    questions: extracted,
    suggestedTitle,
    mode: importMode,
  }: {
    questions: ExtractedQuestion[];
    suggestedTitle: string;
    mode: "replace" | "append";
  }) => {
    if (suggestedTitle && !title.trim()) {
      setTitle(suggestedTitle);
    }
    setQuestions((prev) => {
      if (importMode === "replace") return extracted;
      const hasOnlyEmpty =
        prev.length === 1 && !prev[0].question_text.trim();
      return hasOnlyEmpty ? extracted : [...prev, ...extracted];
    });
    setError("");
    setSuccess("");
  };

  const totalMarks = questions.reduce(
    (sum, q) => sum + (parseFloat(q.marks) || 0),
    0
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!title.trim()) {
      setError("Please enter a CBT title.");
      return;
    }

    const filledQuestions = questions.filter((q) => q.question_text.trim());
    if (filledQuestions.length === 0) {
      setError("Add at least one question before saving.");
      return;
    }

    setSaving(true);
    try {
      const endpoint =
        mode === "edit" && testId
          ? `/api/test-series/manage/tests/${testId}/`
          : "/api/test-series/manage/tests/";

      const res = await fetch(endpoint, {
        method: mode === "edit" ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          test_series: testSeries ? Number(testSeries) : null,
          access_type: accessType,
          duration_minutes: Math.max(1, Number(durationMinutes) || 60),
          max_attempts: Math.max(0, Number(maxAttempts) || 0),
          is_published: isPublished,
          questions: filledQuestions.map((q, idx) => ({
            ...q,
            order: idx + 1,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push("/auth/login");
        return;
      }
      if (!res.ok) {
        throw new Error(data.detail || "Unable to save CBT test.");
      }

      setSuccess(
        mode === "edit"
          ? "CBT test updated successfully."
          : "CBT test created successfully."
      );
      setTimeout(() => {
        router.push("/dashboard/cbt/edit");
      }, 650);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#ffe3c3] px-4 py-10 text-[#171717] sm:px-6">
        <div className="mx-auto max-w-4xl rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-8 font-mono text-sm font-semibold">
          Loading CBT editor...
        </div>
      </main>
    );
  }

  const inputCls =
    "w-full rounded-xl border-2 border-[#171717] bg-white px-3.5 py-2.5 text-sm text-[#171717] outline-none transition focus:border-[#b45309]";
  const labelCls = "mb-1 block text-xs font-bold uppercase tracking-wide text-[#171717]/80";

  return (
    <main className="min-h-screen bg-[#ffe3c3] px-4 py-8 text-[#171717] sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-md bg-[#171717] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#ffe3c3]">
              {mode === "edit" ? "Edit CBT" : "New CBT"}
            </span>
            <h1 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              {mode === "edit" ? "Update CBT Test" : "Create CBT Test"}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/cbt/edit"
              className="rounded-xl border-2 border-[#171717] bg-[#fff3e4] px-4 py-2 text-sm font-bold hover:bg-[#171717]/10"
            >
              Manage CBTs
            </Link>
            <Link
              href="/dashboard"
              className="rounded-xl border-2 border-[#171717] bg-transparent px-4 py-2 text-sm font-bold hover:bg-[#171717]/10"
            >
              ← Dashboard
            </Link>
          </div>
        </header>

        {error && (
          <div className="rounded-xl border-2 border-red-700 bg-red-100 px-4 py-3 text-sm font-semibold text-red-900">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-xl border-2 border-emerald-700 bg-emerald-100 px-4 py-3 text-sm font-semibold text-emerald-950">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Optional AI Agent Import */}
          <DocumentImportCard onExtracted={handleDocumentExtracted} />

          {/* Step 1: Simple Basic Details */}
          <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717] sm:p-6">
            <h2 className="mb-4 text-lg font-black">1. Test Details</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="cbt-title" className={labelCls}>
                  CBT Title *
                </label>
                <input
                  id="cbt-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. NIMCET Full Mock Test 2"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="cbt-series" className={labelCls}>
                  Test Series
                </label>
                <select
                  id="cbt-series"
                  value={testSeries}
                  onChange={(e) => setTestSeries(e.target.value)}
                  className={inputCls}
                >
                  <option value="">— Standalone —</option>
                  {seriesOptions.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cbt-access" className={labelCls}>
                  Access Type
                </label>
                <select
                  id="cbt-access"
                  value={accessType}
                  onChange={(e) =>
                    setAccessType(e.target.value as "free" | "series" | "paid")
                  }
                  className={inputCls}
                >
                  <option value="free">Free</option>
                  <option value="series">Included in Test Series</option>
                  <option value="paid">Standalone Paid</option>
                </select>
              </div>

              <div>
                <label htmlFor="cbt-duration" className={labelCls}>
                  Duration (Minutes)
                </label>
                <input
                  id="cbt-duration"
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="cbt-attempts" className={labelCls}>
                  Max Attempts (0 = Unlimited)
                </label>
                <input
                  id="cbt-attempts"
                  type="number"
                  min={0}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cbt-desc" className={labelCls}>
                  Short Description
                </label>
                <textarea
                  id="cbt-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional summary shown to students"
                  className={inputCls}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                    className="h-4 w-4 accent-[#b45309]"
                  />
                  Publish immediately (visible to students)
                </label>
              </div>
            </div>
          </section>

          {/* Step 2: Clean Question Builder */}
          <section className="rounded-2xl border-2 border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717] sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-black">2. Questions</h2>
                <p className="font-mono text-xs text-[#171717]/75">
                  {questions.length} Qs · Total {totalMarks} marks
                </p>
              </div>
              <button
                type="button"
                onClick={addQuestion}
                className="cursor-pointer rounded-xl border-2 border-[#171717] bg-[#171717] px-4 py-2 text-sm font-bold text-[#ffe3c3] transition hover:bg-[#b45309] hover:border-[#b45309]"
              >
                + Add Question
              </button>
            </div>

            <div className="space-y-4">
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border-2 border-[#171717] bg-[#ffe3c3]/60 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-extrabold uppercase text-[#b45309]">
                      Question {idx + 1}
                    </span>
                    <button
                      type="button"
                      disabled={questions.length <= 1}
                      onClick={() => removeQuestion(idx)}
                      className="cursor-pointer rounded-lg border border-red-700 px-2.5 py-1 text-xs font-bold text-red-800 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mb-3 grid gap-3 sm:grid-cols-4">
                    <div>
                      <label className={labelCls}>Section</label>
                      <select
                        value={q.section}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            section: e.target.value as QuestionDraft["section"],
                          })
                        }
                        className={inputCls}
                      >
                        <option value="maths">Mathematics</option>
                        <option value="analytical">Analytical</option>
                        <option value="computer">Computer</option>
                        <option value="english">English</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Correct</label>
                      <select
                        value={q.correct_option}
                        onChange={(e) =>
                          updateQuestion(idx, {
                            correct_option: e.target.value as QuestionDraft["correct_option"],
                          })
                        }
                        className={inputCls}
                      >
                        <option value="A">Option A</option>
                        <option value="B">Option B</option>
                        <option value="C">Option C</option>
                        <option value="D">Option D</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Marks (+)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={q.marks}
                        onChange={(e) =>
                          updateQuestion(idx, { marks: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Negative (-)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={q.negative_marks}
                        onChange={(e) =>
                          updateQuestion(idx, { negative_marks: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className={labelCls}>Question Text *</label>
                    <textarea
                      rows={2}
                      required
                      value={q.question_text}
                      onChange={(e) =>
                        updateQuestion(idx, { question_text: e.target.value })
                      }
                      placeholder="Write the question clearly..."
                      className={inputCls}
                    />
                  </div>

                  <div className="mb-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>Option A *</label>
                      <input
                        type="text"
                        required
                        value={q.option_a}
                        onChange={(e) =>
                          updateQuestion(idx, { option_a: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Option B *</label>
                      <input
                        type="text"
                        required
                        value={q.option_b}
                        onChange={(e) =>
                          updateQuestion(idx, { option_b: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Option C *</label>
                      <input
                        type="text"
                        required
                        value={q.option_c}
                        onChange={(e) =>
                          updateQuestion(idx, { option_c: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Option D *</label>
                      <input
                        type="text"
                        required
                        value={q.option_d}
                        onChange={(e) =>
                          updateQuestion(idx, { option_d: e.target.value })
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={labelCls}>Explanation (Optional)</label>
                    <input
                      type="text"
                      value={q.explanation}
                      onChange={(e) =>
                        updateQuestion(idx, { explanation: e.target.value })
                      }
                      placeholder="Shown to students after they submit"
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-3 pb-6">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-xl border-2 border-[#171717] bg-[#171717] px-6 py-3 text-sm font-black text-[#ffe3c3] shadow-[3px_3px_0px_#171717] transition hover:bg-[#b45309] hover:border-[#b45309] disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : mode === "edit"
                ? "Save CBT Changes"
                : "Create CBT Test"}
            </button>
            <button
              type="button"
              onClick={addQuestion}
              className="cursor-pointer rounded-xl border-2 border-[#171717] bg-[#fff3e4] px-5 py-3 text-sm font-bold hover:bg-[#171717]/10"
            >
              + Add Another Question
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

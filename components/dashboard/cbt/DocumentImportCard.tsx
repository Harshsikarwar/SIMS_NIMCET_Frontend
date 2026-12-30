"use client";

import { DragEvent, useRef, useState } from "react";

export interface ExtractedQuestion {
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

interface DocumentImportCardProps {
  onExtracted: (payload: {
    questions: ExtractedQuestion[];
    suggestedTitle: string;
    mode: "replace" | "append";
  }) => void;
}

const ACCEPTED = ".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp";

export default function DocumentImportCard({
  onExtracted,
}: DocumentImportCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [importMode, setImportMode] = useState<"replace" | "append">("replace");
  const [dragging, setDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setFile(dropped);
      setError("");
      setStatus("");
      setWarnings([]);
    }
  };

  const handleExtract = async () => {
    if (!file) {
      setError("Please select a PDF, DOCX, TXT, CSV, or image file first.");
      return;
    }

    setExtracting(true);
    setError("");
    setStatus("");
    setWarnings([]);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/test-series/manage/tests/parse-document/", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.detail || "Could not extract questions from document.");
      }

      const extracted: ExtractedQuestion[] = Array.isArray(data.questions)
        ? data.questions
        : [];
      if (extracted.length === 0) {
        throw new Error("No questions were found in this document.");
      }

      onExtracted({
        questions: extracted,
        suggestedTitle: String(data.suggested_title || ""),
        mode: importMode,
      });

      setWarnings(Array.isArray(data.warnings) ? data.warnings : []);
      setStatus(
        `Extracted ${extracted.length} question${extracted.length === 1 ? "" : "s"} from "${file.name}" (${data.parser || "AI"}). Review below before saving.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Extraction failed.");
    } finally {
      setExtracting(false);
    }
  };

  return (
    <section className="rounded-2xl border-2 border-dashed border-[#171717] bg-[#fff3e4] p-5 shadow-[4px_4px_0px_#171717] sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-md bg-[#b45309] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
            AI Agent Import
          </span>
          <h2 className="mt-1.5 text-lg font-black text-[#171717]">
            Build CBT from Document
          </h2>
          <p className="text-xs text-[#171717]/75 sm:text-sm">
            Upload a question paper (PDF, DOCX, TXT, CSV, or photo). Gemini reads
            every question, option, and answer and fills the editor below.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => setImportMode("replace")}
            className={`cursor-pointer rounded-lg border-2 border-[#171717] px-2.5 py-1 transition ${
              importMode === "replace"
                ? "bg-[#171717] text-[#ffe3c3]"
                : "bg-transparent text-[#171717]"
            }`}
          >
            Replace
          </button>
          <button
            type="button"
            onClick={() => setImportMode("append")}
            className={`cursor-pointer rounded-lg border-2 border-[#171717] px-2.5 py-1 transition ${
              importMode === "append"
                ? "bg-[#171717] text-[#ffe3c3]"
                : "bg-transparent text-[#171717]"
            }`}
          >
            Append
          </button>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-between gap-3 rounded-xl border-2 border-[#171717] p-4 transition sm:flex-row ${
          dragging ? "bg-[#f7c894]/70" : "bg-[#ffe3c3]/50"
        }`}
      >
        <div className="min-w-0 text-center sm:text-left">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED}
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0] || null;
              setFile(selected);
              setError("");
              setStatus("");
              setWarnings([]);
            }}
          />
          {file ? (
            <p className="truncate font-mono text-xs font-bold text-[#171717]">
              Selected: {file.name}{" "}
              <span className="opacity-65">
                ({Math.max(1, Math.round(file.size / 1024))} KB)
              </span>
            </p>
          ) : (
            <p className="font-mono text-xs text-[#171717]/75">
              Drag &amp; drop a PDF, DOCX, TXT, CSV, or image here (max 15 MB)
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            disabled={extracting}
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer rounded-xl border-2 border-[#171717] bg-[#fff3e4] px-3.5 py-2 text-xs font-bold text-[#171717] hover:bg-[#171717]/10 disabled:opacity-50"
          >
            {file ? "Change File" : "Choose File"}
          </button>

          <button
            type="button"
            disabled={!file || extracting}
            onClick={handleExtract}
            className="cursor-pointer rounded-xl border-2 border-[#171717] bg-[#171717] px-4 py-2 text-xs font-bold text-[#ffe3c3] transition hover:bg-[#b45309] hover:border-[#b45309] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {extracting ? "Extracting..." : "Extract Questions →"}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border-2 border-red-700 bg-red-100 px-3.5 py-2.5 text-xs font-semibold text-red-900">
          {error}
        </div>
      )}

      {status && (
        <div className="mt-3 rounded-xl border-2 border-emerald-700 bg-emerald-100 px-3.5 py-2.5 text-xs font-semibold text-emerald-950">
          {status}
        </div>
      )}

      {warnings.length > 0 && (
        <ul className="mt-3 space-y-1 rounded-xl border-2 border-amber-600 bg-amber-100 px-4 py-2.5 text-xs font-semibold text-amber-950 list-disc pl-6">
          {warnings.slice(0, 6).map((w, i) => (
            <li key={i}>{w}</li>
          ))}
          {warnings.length > 6 && (
            <li>...and {warnings.length - 6} more warnings.</li>
          )}
        </ul>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { MockTestItem, TestSeriesItem } from "./TestSeriesCard";

interface EnrollModalProps {
  series: TestSeriesItem;
  tests: MockTestItem[];
  onClose: () => void;
  onEnrolled: (seriesId: number) => void;
  onRequireLogin: () => void;
}

type ModalStep = "summary" | "processing" | "success" | "order_created";

export default function EnrollModal({
  series,
  tests,
  onClose,
  onEnrolled,
  onRequireLogin,
}: EnrollModalProps) {
  const effectiveNum = parseFloat(series.effective_price);
  const isFree = Number.isFinite(effectiveNum) && effectiveNum === 0;
  const hasDiscount =
    !isFree &&
    series.discount_price !== null &&
    parseFloat(series.discount_price) < parseFloat(series.price);

  const [step, setStep] = useState<ModalStep>("summary");
  const [error, setError] = useState("");
  const [recordId, setRecordId] = useState<number | null>(null);
  const [amountPaid, setAmountPaid] = useState(series.effective_price);

  // Close on Escape key
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && step !== "processing") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, step]);

  const handleConfirm = async () => {
    setError("");
    setStep("processing");

    const minDelay = new Promise((resolve) => setTimeout(resolve, 650));

    try {
      const [res] = await Promise.all([
        fetch("/api/test-series/payments/create/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ test_series_id: series.id }),
        }),
        minDelay,
      ]);

      if (res.status === 401) {
        onRequireLogin();
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        // Already enrolled edge-case: smoothly treat as enrolled
        if (data.enrolled) {
          onEnrolled(series.id);
          setStep("success");
          return;
        }
        setError(data.detail || "Unable to complete enrollment.");
        setStep("summary");
        return;
      }

      setRecordId(data.id ?? null);
      setAmountPaid(data.amount ?? series.effective_price);

      if (data.enrolled && data.is_free) {
        onEnrolled(series.id);
        setStep("success");
      } else {
        setStep("order_created");
      }
    } catch {
      setError("Network error while processing your request.");
      setStep("summary");
    }
  };

  const firstTest = tests[0] || null;
  const testCount = tests.length > 0 ? tests.length : series.total_tests;

  return (
    <div
      className="ts-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="enroll-modal-title"
      onClick={() => {
        if (step !== "processing") onClose();
      }}
    >
      <div
        className="ts-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Terminal-style header matching CBT theme */}
        <div className="ts-modal-bar">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f87171]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#fbbf24]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#34d399]" />
          </div>
          <span className="truncate font-mono text-xs text-[#ffe3c3]/80">
            {isFree ? "free-enrollment" : "checkout"} · {series.slug}
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={step === "processing"}
            aria-label="Close modal"
            className="cursor-pointer rounded px-1.5 py-0.5 font-mono text-xs font-bold text-[#ffe3c3] hover:bg-white/10 disabled:opacity-40"
          >
            ✕
          </button>
        </div>

        <div className="p-6 sm:p-7">
          {step === "summary" && (
            <div className="ts-step-enter">
              <span
                className={`ts-banner-badge ${isFree ? "ts-banner-badge--free" : ""}`}
              >
                {isFree ? "Zero-Cost Enrollment" : "Series Checkout"}
              </span>

              <h2
                id="enroll-modal-title"
                className="mt-3 text-2xl font-black tracking-tight text-[var(--ts-ink)]"
              >
                {series.title}
              </h2>

              <p className="mt-1.5 text-sm text-[var(--ts-muted)]">
                {isFree
                  ? "Confirm enrollment to unlock all CBT tests inside this free series. No payment or card is needed."
                  : "Review your order summary before proceeding to payment."}
              </p>

              {/* Price Summary Box */}
              <div className="ts-receipt mt-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--ts-muted)]">Included Tests</span>
                  <strong className="font-mono text-[var(--ts-ink)]">
                    {testCount} CBT {testCount === 1 ? "Test" : "Tests"}
                  </strong>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--ts-muted)]">Validity</span>
                  <strong className="font-mono text-[var(--ts-ink)]">
                    {series.validity_days} Days
                  </strong>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--ts-muted)]">Series Price</span>
                  <span className="font-mono">
                    {hasDiscount && (
                      <span className="mr-2 text-xs text-[var(--ts-muted)] line-through">
                        ₹{series.price}
                      </span>
                    )}
                    <strong className="text-[var(--ts-ink)]">
                      {isFree ? "₹0.00" : `₹${series.effective_price}`}
                    </strong>
                  </span>
                </div>
                {isFree && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--ts-muted)]">Starter Discount</span>
                    <strong className="font-mono text-[var(--ts-free-ink)]">
                      100% OFF
                    </strong>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-dashed border-[var(--ts-border)]/35 pt-3 text-base">
                  <span className="font-bold text-[var(--ts-ink)]">Total Payable</span>
                  <strong
                    className={`font-mono text-xl font-black ${
                      isFree
                        ? "text-[var(--ts-free-ink)]"
                        : "text-[var(--ts-accent)]"
                    }`}
                  >
                    {isFree ? "FREE (₹0)" : `₹${series.effective_price}`}
                  </strong>
                </div>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border-2 border-red-700 bg-red-100 px-3.5 py-2.5 text-sm font-semibold text-red-900">
                  {error}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleConfirm}
                  className={`ts-cta flex-1 ${isFree ? "ts-cta--free" : ""}`}
                >
                  {isFree
                    ? "Confirm Free Enrollment →"
                    : `Proceed to Pay ₹${series.effective_price} →`}
                </button>
              </div>
              {isFree && (
                <p className="mt-3 text-center font-mono text-[11px] text-[var(--ts-muted)]">
                  No actual payment occurs for free test series.
                </p>
              )}
            </div>
          )}

          {step === "processing" && (
            <div className="ts-step-enter flex flex-col items-center py-8 text-center">
              <div className="ts-spinner" aria-hidden="true" />
              <h3 className="mt-5 text-lg font-extrabold text-[var(--ts-ink)]">
                {isFree ? "Enrolling you in..." : "Creating payment order..."}
              </h3>
              <p className="mt-1 font-mono text-xs text-[var(--ts-muted)]">
                {isFree
                  ? "Unlocking your CBT tests (no payment charged)"
                  : "Preparing your checkout summary"}
              </p>
            </div>
          )}

          {step === "success" && (
            <div className="ts-step-enter relative flex flex-col items-center py-2 text-center">
              <div className="ts-confetti-wrap" aria-hidden="true">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`ts-confetti-dot ts-confetti-dot--${idx}`}
                  />
                ))}
              </div>

              <div className="ts-check-circle" aria-hidden="true">
                <svg viewBox="0 0 52 52" className="ts-check-svg">
                  <path
                    className="ts-check-path"
                    fill="none"
                    d="M14 27l7.5 7.5L38 18"
                  />
                </svg>
              </div>

              <span className="ts-banner-badge ts-banner-badge--free mt-4">
                Enrolled Successfully
              </span>

              <h2
                id="enroll-modal-title"
                className="mt-3 text-2xl font-black text-[var(--ts-ink)]"
              >
                You&apos;re in! 🎉
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-[var(--ts-muted)]">
                You are now enrolled in <strong>{series.title}</strong>. All{" "}
                {testCount} CBT {testCount === 1 ? "test is" : "tests are"} unlocked
                and ready.
              </p>

              <div className="ts-receipt mt-5 w-full text-left">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--ts-muted)]">Enrollment ID</span>
                  <strong className="text-[var(--ts-ink)]">
                    #{recordId ?? "FREE"}
                  </strong>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--ts-muted)]">Amount Paid</span>
                  <strong className="text-[var(--ts-free-ink)]">
                    ₹{amountPaid} (FREE)
                  </strong>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--ts-muted)]">Status</span>
                  <strong className="text-[var(--ts-free-ink)]">
                    ACTIVE · UNLOCKED
                  </strong>
                </div>
              </div>

              <div className="mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
                {firstTest && (
                  <Link
                    href={`/cbt/${firstTest.slug}`}
                    className="ts-cta ts-cta--free flex-1"
                  >
                    Start Test Now →
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="ts-cta flex-1 !bg-[var(--ts-surface)] !text-[var(--ts-ink)]"
                >
                  View Series
                </button>
              </div>
            </div>
          )}

          {step === "order_created" && (
            <div className="ts-step-enter flex flex-col items-center py-2 text-center">
              <div className="ts-check-circle ts-check-circle--amber" aria-hidden="true">
                <span className="font-mono text-2xl font-black text-[var(--ts-accent)]">
                  ₹
                </span>
              </div>
              <h2
                id="enroll-modal-title"
                className="mt-4 text-2xl font-black text-[var(--ts-ink)]"
              >
                Order #{recordId} Created
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[var(--ts-muted)]">
                Your order for <strong>{series.title}</strong> (₹{amountPaid}) is
                ready. Online payment gateway integration will be enabled soon.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="ts-cta mt-6 w-full"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { FormEvent, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import GuestOnly from "@/components/GuestOnly/GuestOnly";

import "./ForgotPassword.css";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

/* Backend endpoints for this flow (change them if yours are named differently) */
const SEND_OTP_PATH = "/api/auth/password-reset/";
const RESET_PASSWORD_PATH = "/api/auth/password-reset/confirm/";

const LOGIN_PATH = "/auth/login";
const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;
const REDIRECT_SECONDS = 5;

type Step = "email" | "otp" | "password" | "done";

type ApiResponse = {
  detail?: string;
  message?: string;
};

const STEPS: Array<{ id: Step; label: string }> = [
  { id: "email", label: "Email" },
  { id: "otp", label: "Verify" },
  { id: "password", label: "New password" },
];

/* A C line that changes with each step */
const STEP_CODE: Record<Step, string> = {
  email: "send_otp(email);",
  otp: "verify(otp);",
  password: "pwd = hash(new_pwd);",
  done: "return 0;",
};

/* Decorative floating symbols. Fixed values (no Math.random) so the server
   and the browser render identical markup and Next.js has no hydration mismatch. */
const floaters: Array<{ s: string; x: number; y: number; size: number; delay: number; code?: boolean }> = [
  { s: "π", x: 8, y: 18, size: 34, delay: 0 },
  { s: "∑", x: 86, y: 26, size: 32, delay: 1.4 },
  { s: "#include", x: 60, y: 9, size: 13, delay: 0.7, code: true },
  { s: "printf()", x: 6, y: 46, size: 13, delay: 2.1, code: true },
  { s: "∫", x: 90, y: 52, size: 36, delay: 0.4 },
  { s: "{ }", x: 10, y: 72, size: 22, delay: 1.8, code: true },
  { s: "√x", x: 78, y: 76, size: 28, delay: 1.1 },
  { s: "i++", x: 44, y: 92, size: 15, delay: 2.5, code: true },
  { s: "θ", x: 30, y: 34, size: 28, delay: 2.9 },
];

/* ---------- Error messages ----------
   Django REST Framework sends errors in many shapes, for example
   { "detail": "..." }, { "email": ["..."] } or { "non_field_errors": ["..."] }.
   This reads all of them so the real reason is shown instead of a generic message. */
const NETWORK_ERROR_MESSAGE =
  "Cannot reach the server. Please check your internet connection and try again.";

function collectMessages(value: unknown, out: string[] = [], depth = 0): string[] {
  if (value == null || depth > 3) return out;
  if (typeof value === "string") {
    if (value.trim()) out.push(value.trim());
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectMessages(item, out, depth + 1));
  } else if (typeof value === "object") {
    Object.values(value as Record<string, unknown>).forEach((item) =>
      collectMessages(item, out, depth + 1)
    );
  }
  return out;
}

function extractMessage(data: unknown, status: number): string {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    for (const key of ["detail", "message", "error"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }

    const messages = Array.from(new Set(collectMessages(record)));
    if (messages.length) return messages.slice(0, 2).join(" ");
  }

  if (status === 400) return "Please check the details you entered and try again.";
  if (status === 403) return "You do not have permission to do this.";
  if (status === 404) return "This service was not found. Please contact support.";
  if (status === 429) return "Too many attempts. Please wait a moment and try again.";
  if (status >= 500) return "The server had a problem. Please try again shortly.";
  return `Request failed (${status}). Please try again.`;
}

function getCsrfToken(): string {
  if (typeof document === "undefined") return "";

  const csrfCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("csrftoken="));

  return csrfCookie
    ? decodeURIComponent(csrfCookie.split("=").slice(1).join("="))
    : "";
}

async function postJson(endpoint: string, payload: object): Promise<ApiResponse> {
  const csrfToken = getCsrfToken();

  let response: Response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(csrfToken && { "X-CSRFToken": csrfToken }),
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }

  // Read the body as text first so an HTML error page never breaks parsing
  const raw = await response.text();
  let data: unknown = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(extractMessage(data, response.status));
  }

  return data as ApiResponse;
}

export default function ForgotPassword() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("email");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [cooldown, setCooldown] = useState(0);
  const [redirectIn, setRedirectIn] = useState(REDIRECT_SECONDS);

  const normalizedEmail = email.trim().toLowerCase();
  const stepIndex = STEPS.findIndex((s) => s.id === step);

  // Resend OTP countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  // After a successful reset, send the user to the login page
  useEffect(() => {
    if (step !== "done") return;

    if (redirectIn <= 0) {
      router.replace(LOGIN_PATH);
      return;
    }

    const timer = window.setTimeout(() => setRedirectIn((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [step, redirectIn, router]);

  const clearMessages = () => {
    setError("");
    setMessage("");
  };

  /* ---------- Step 1: send OTP ---------- */
  const sendOtp = async (isResend = false) => {
    if (loading) return;

    clearMessages();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const data = await postJson(SEND_OTP_PATH, { email: normalizedEmail });

      setStep("otp");
      setOtp("");
      setCooldown(RESEND_SECONDS);
      setMessage(
        data.detail ||
          data.message ||
          (isResend
            ? "A new OTP has been sent."
            : "If this email is registered, an OTP has been sent to it.")
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send the OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sendOtp(false);
  };

  /* ---------- Step 2: verify OTP ---------- */
  const handleVerifyOtp = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    clearMessages();

    if (otp.length !== OTP_LENGTH) {
        setError(`Please enter the ${OTP_LENGTH}-digit OTP.`);
        return;
    }

    setStep("password");

    setMessage(
        "OTP entered. It will be verified when you submit your new password."
    );
    };

  /* ---------- Step 3: set new password ---------- */
  const handleResetPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    clearMessages();

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password.length > 128) {
      setError("Password is too long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      // The OTP is sent again so the server can confirm it before changing the password.
      await postJson(RESET_PASSWORD_PATH, {
        email: normalizedEmail,
        otp,
        new_password: password,
        confirm_password: confirmPassword,
      });

      setPassword("");
      setConfirmPassword("");
      setOtp("");
      setRedirectIn(REDIRECT_SECONDS);
      setStep("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reset the password.");
    } finally {
      setLoading(false);
    }
  };

  const startOver = () => {
    clearMessages();
    setStep("email");
    setOtp("");
    setPassword("");
    setConfirmPassword("");
    setCooldown(0);
  };

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  return (
    <GuestOnly>
      <main className="fp-page">
        <section className="fp-card">
          {/* Ongoing animated decoration: maths symbols, C tokens and sine waves */}
          <div className="fp-deco" aria-hidden="true">
            {floaters.map((f) => (
              <span
                key={f.s}
                className={f.code ? "is-code" : undefined}
                style={
                  {
                    left: `${f.x}%`,
                    top: `${f.y}%`,
                    fontSize: `${f.size}px`,
                    animationDelay: `${f.delay}s`,
                  } as CSSProperties
                }
              >
                {f.s}
              </span>
            ))}

            <svg className="fp-wave fp-wave-a" viewBox="0 0 800 60" preserveAspectRatio="none">
              <path d="M0 30 Q50 0 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30" />
            </svg>
            <svg className="fp-wave fp-wave-b" viewBox="0 0 800 60" preserveAspectRatio="none">
              <path d="M0 30 Q50 60 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30" />
            </svg>
          </div>

          <div className="fp-content">
            {/* SIMS NIMCET brand bar */}
            <div className="fp-brandbar" aria-hidden="true">
              <span className="fp-orbit">
                ∑
                <i>
                  <b>π</b>
                </i>
                <i>
                  <b>{"{ }"}</b>
                </i>
              </span>

              <span className="fp-brandtext">
                <strong>SIMS NIMCET</strong>
                <code className="fp-typed">
                  <span>printf(&quot;SIMS NIMCET&quot;);</span>
                </code>
              </span>
            </div>

            {step !== "done" && (
              <>
                <h1 className="fp-title">Forgot password</h1>

                {/* Progress */}
                <ol className="fp-steps" aria-label="Progress">
                  {STEPS.map((s, index) => {
                    const state =
                      index < stepIndex ? "is-done" : index === stepIndex ? "is-active" : "";

                    return (
                      <li
                        key={s.id}
                        className={state}
                        aria-current={index === stepIndex ? "step" : undefined}
                      >
                        <span className="fp-step-num">
                          {index < stepIndex ? "✓" : index + 1}
                        </span>
                        <span className="fp-step-label">{s.label}</span>
                      </li>
                    );
                  })}
                </ol>

                <code className="fp-stepcode" aria-hidden="true">
                  {STEP_CODE[step]}
                </code>
              </>
            )}

            {/* Messages */}
            {error && (
              <div className="fp-alert error" role="alert">
                {error}
              </div>
            )}

            {message && step !== "done" && (
              <div className="fp-alert success" role="status">
                {message}
              </div>
            )}

            {/* ---------- Step 1: email ---------- */}
            {step === "email" && (
              <form key="email" className="fp-panel" onSubmit={handleEmailSubmit} noValidate>
                <p className="fp-lead">
                  Enter the email you registered with and we will send you an OTP.
                </p>

                <div className="fp-field">
                  <label htmlFor="fp-email">Email address</label>
                  <input
                    id="fp-email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setError("");
                    }}
                    autoComplete="email"
                    maxLength={254}
                    disabled={loading}
                    autoFocus
                    required
                  />
                </div>

                <button type="submit" className="fp-submit" disabled={loading}>
                  {loading ? "Sending OTP..." : "Send OTP"}
                </button>
              </form>
            )}

            {/* ---------- Step 2: OTP ---------- */}
            {step === "otp" && (
              <form key="otp" className="fp-panel" onSubmit={handleVerifyOtp} noValidate>
                <p className="fp-lead">
                  Enter the {OTP_LENGTH}-digit OTP sent to
                </p>

                <div className="fp-email-chip">
                  <span>{normalizedEmail}</span>
                  <button
                    type="button"
                    onClick={startOver}
                    disabled={loading}
                  >
                    Change
                  </button>
                </div>

                <div className="fp-field">
                  <label htmlFor="fp-otp">Enter OTP</label>
                  <input
                    id="fp-otp"
                    className="fp-otp-input"
                    type="text"
                    inputMode="numeric"
                    placeholder="• • • • • •"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH));
                      setError("");
                    }}
                    maxLength={OTP_LENGTH}
                    autoComplete="one-time-code"
                    disabled={loading}
                    autoFocus
                    required
                  />
                </div>

                <button type="submit" className="fp-submit" disabled={loading}>
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>

                <div className="fp-resend-row">
                  {cooldown > 0 ? (
                    <span className="fp-cooldown">Resend OTP in {cooldown}s</span>
                  ) : (
                    <button
                      type="button"
                      className="fp-link-btn"
                      onClick={() => sendOtp(true)}
                      disabled={loading}
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </form>
            )}

            {/* ---------- Step 3: new password ---------- */}
            {step === "password" && (
              <form key="password" className="fp-panel" onSubmit={handleResetPassword} noValidate>
                <p className="fp-verified">✓ Email verified. Set your new password.</p>

                <div className="fp-field">
                  <label htmlFor="fp-password">New password</label>

                  <div className="fp-password-wrapper">
                    <input
                      id="fp-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a new password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError("");
                      }}
                      autoComplete="new-password"
                      maxLength={128}
                      disabled={loading}
                      autoFocus
                      required
                    />

                    <button
                      type="button"
                      className="fp-show-password"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      disabled={loading}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <span className="fp-hint">Use at least 8 characters.</span>
                </div>

                <div className="fp-field">
                  <label htmlFor="fp-confirm-password">Confirm password</label>
                  <input
                    id="fp-confirm-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Confirm your new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      setError("");
                    }}
                    autoComplete="new-password"
                    maxLength={128}
                    disabled={loading}
                    required
                  />

                  {confirmPassword.length > 0 && (
                    <span className={`fp-match ${passwordsMatch ? "ok" : "no"}`}>
                      {passwordsMatch ? "✓ Passwords match" : "Passwords do not match yet"}
                    </span>
                  )}
                </div>

                <button type="submit" className="fp-submit" disabled={loading}>
                  {loading ? "Saving..." : "Set new password"}
                </button>

                <div className="fp-resend-row">
                  <button
                    type="button"
                    className="fp-link-btn"
                    onClick={startOver}
                    disabled={loading}
                  >
                    Start over
                  </button>
                </div>
              </form>
            )}

            {/* ---------- Done ---------- */}
            {step === "done" && (
              <div key="done" className="fp-panel fp-done" role="status">
                <span className="fp-done-badge" aria-hidden="true">
                  ✓
                </span>

                <h1 className="fp-title">Password updated</h1>

                <p className="fp-lead">
                  Your password has been changed. You can now log in with your new password.
                </p>

                <Link href={LOGIN_PATH} className="fp-submit fp-login-btn">
                  Go to login
                </Link>

                <code className="fp-stepcode" aria-hidden="true">
                  {STEP_CODE.done}
                </code>

                <p className="fp-redirect">
                  Taking you to login in {Math.max(redirectIn, 0)}s...
                </p>
              </div>
            )}

            {step !== "done" && (
              <p className="fp-back">
                Remembered your password? <Link href={LOGIN_PATH}>Log in</Link>
              </p>
            )}
          </div>
        </section>
      </main>
    </GuestOnly>
  );
}
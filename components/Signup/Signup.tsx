"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import "./Signup.css";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import GuestOnly from "@/components/GuestOnly/GuestOnly";
import { checkAuth } from "@/utils/auth";

const API_URL = "";

/* Google OAuth "Web application" client ID (public, safe in the browser).
   Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to .env.local */
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

/* Same backend endpoint the Login page uses. It verifies the Google token,
   creates the account if the email is new, and sets the HttpOnly cookies. */
const GOOGLE_LOGIN_PATH = "/api/auth/google/";

/* Seconds the user must wait before asking for another OTP */
const RESEND_SECONDS = 60;

const formatTime = (totalSeconds: number) =>
  `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;

type ApiResponse = {
  detail?: string;
  message?: string;
};

/* Minimal typing for Google Identity Services */
type GoogleIdApi = {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};

const getGoogleId = (): GoogleIdApi | undefined =>
  (window as unknown as { google?: { accounts?: { id?: GoogleIdApi } } }).google
    ?.accounts?.id;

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
const TIMEOUT_ERROR_MESSAGE =
  "The server took too long to respond. Your request may still have gone through — please try logging in or retry in a moment.";
const ALREADY_EXISTS_REGEX = /already (exists|registered)/i;
const REQUEST_TIMEOUT_MS = 30000;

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

function extractMessage(data: unknown, status: number, fallback?: string): string {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    for (const key of ["detail", "message", "error"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }

    const messages = Array.from(new Set(collectMessages(record)));
    if (messages.length) return messages.slice(0, 2).join(" ");
  }

  if (fallback) return fallback;
  if (status === 400) return "Please check the details you entered and try again.";
  if (status === 401) return "Your credentials are not valid.";
  if (status === 403) return "You do not have permission to do this.";
  if (status === 404) return "This service was not found. Please contact support.";
  if (status === 429) return "Too many attempts. Please wait a moment and try again.";
  if (status >= 500) return "The server had a problem. Please try again shortly.";
  return `Request failed (${status}). Please try again.`;
}

export default function Signup() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [activeAction, setActiveAction] = useState<
    null | "otp" | "verify" | "signup" | "google"
  >(null);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Resend OTP timer. resendAt is the time (ms) when resending is allowed again.
  const [resendAt, setResendAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [otpEmail, setOtpEmail] = useState("");

  const [gsiLoaded, setGsiLoaded] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  // Tick every half second while the resend timer is running. It compares real
  // clock time, so the countdown stays correct even if the tab was in the background.
  useEffect(() => {
    if (resendAt === null) return;

    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= resendAt) window.clearInterval(id);
    }, 500);

    return () => window.clearInterval(id);
  }, [resendAt]);

  const secondsLeft =
    resendAt === null ? 0 : Math.max(0, Math.ceil((resendAt - now) / 1000));

  // True while the timer is running for the email the OTP was sent to
  const waitingForSameEmail =
    secondsLeft > 0 && email.trim().toLowerCase() === otpEmail;

  // Common API request function with timeout
  const request = async (
    endpoint: string,
    payload: object
  ): Promise<ApiResponse> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

    let response: Response;

    try {
      response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new Error(TIMEOUT_ERROR_MESSAGE);
      }
      throw new Error(NETWORK_ERROR_MESSAGE);
    } finally {
      window.clearTimeout(timeoutId);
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
  };

  // Send OTP
  const handleSendOTP = async () => {
    if (loading) return;

    setError("");
    setMessage("");
    setAlreadyRegistered(false);

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (secondsLeft > 0 && normalizedEmail === otpEmail) {
      setError(`Please wait ${secondsLeft}s before requesting another OTP.`);
      return;
    }

    setLoading(true);
    setActiveAction("otp");

    try {
      const data = await request("/api/auth/resend-otp/", {
        email: normalizedEmail,
      });

      // Start the 60 second resend timer
      const startedAt = Date.now();
      setNow(startedAt);
      setResendAt(startedAt + RESEND_SECONDS * 1000);
      setOtpEmail(normalizedEmail);

      setOtpSent(true);

      setMessage(
        data.detail || data.message || "OTP sent successfully."
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unable to send OTP.";
      if (ALREADY_EXISTS_REGEX.test(msg)) {
        setAlreadyRegistered(true);
        setError(
          "An account with this email is already registered. Please log in instead."
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async () => {
    if (loading) return;

    setError("");
    setMessage("");
    setAlreadyRegistered(false);

    if (!otp.trim()) {
      setError("Please enter the OTP.");
      return;
    }

    setLoading(true);
    setActiveAction("verify");

    try {
      const data = await request("/api/auth/verify-email/", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });

      setEmailVerified(true);
      setOtpSent(false);
      setOtp("");
      setResendAt(null);

      setMessage(
        data.detail || data.message || "Email verified successfully."
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid OTP.";
      if (ALREADY_EXISTS_REGEX.test(msg)) {
        setAlreadyRegistered(true);
        setError(
          "An account with this email is already registered. Please log in instead."
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  // Create account and automatically log in
  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");
    setAlreadyRegistered(false);

    if (!emailVerified) {
      setError("Please verify your email first.");
      return;
    }

    if (!/^\d{10}$/.test(phoneNumber.trim())) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setActiveAction("signup");

    try {
      const data = await request("/api/auth/register/", {
        email: email.trim().toLowerCase(),
        phone_number: phoneNumber.trim(),
        password: password,
        confirm_password: confirmPassword,
      });

      // Django must set access_token and refresh_token cookies
      // before this registration request returns successfully.

      setMessage(
        data.detail || data.message || "Account created successfully."
      );

      // Notify the Header that registration/login has succeeded.
      window.dispatchEvent(new Event("auth-changed"));

      // Redirect to home page.
      router.replace("/");
      router.refresh();

    } catch (err) {
      const msg = err instanceof Error ? err.message : "Signup failed.";
      const isAlreadyExists = ALREADY_EXISTS_REGEX.test(msg);
      const isNetworkOrTimeout =
        msg === TIMEOUT_ERROR_MESSAGE || msg === NETWORK_ERROR_MESSAGE;

      // Under server load, the account may have been created and cookies set
      // even if the client lost the response or timed out. Verify session first.
      if (isAlreadyExists || isNetworkOrTimeout) {
        const session = await checkAuth();
        if (session.authenticated === true) {
          window.dispatchEvent(new Event("auth-changed"));
          router.replace("/");
          router.refresh();
          return;
        }
      }

      if (isAlreadyExists) {
        setAlreadyRegistered(true);
        setError(
          "This email is already registered. Your account may have already been created — please log in instead."
        );
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
      setActiveAction(null);
    }
  };

  // Reset email verification if email changes
  const handleEmailChange = (value: string) => {
    setEmail(value);
    setOtpSent(false);
    setEmailVerified(false);
    setAlreadyRegistered(false);
    setOtp("");
    setError("");
    setMessage("");
  };

  /* ---------------- Sign up with Google ---------------- */

  // Called by Google with a signed ID token once the user picks an account.
  // Google already verified the email, so no OTP is needed on this path.
  const handleGoogleCredential = async (credential?: string) => {
    if (loading) return;

    setError("");
    setMessage("");

    if (!credential) {
      setError("Google sign-up failed. Please try again.");
      return;
    }

    setLoading(true);

    try {
      await request(GOOGLE_LOGIN_PATH, { credential });

      // Django sets the HttpOnly cookies, same as the normal signup.
      window.dispatchEvent(new Event("auth-changed"));

      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google sign-up failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Keep the newest handler available to the Google callback
  const googleHandlerRef = useRef(handleGoogleCredential);
  useEffect(() => {
    googleHandlerRef.current = handleGoogleCredential;
  });

  // If the Google script was already loaded (client-side navigation)
  useEffect(() => {
    if (getGoogleId()) setGsiLoaded(true);
  }, []);

  // Set up and draw the official Google button once the script is ready
  useEffect(() => {
    if (!gsiLoaded || !GOOGLE_CLIENT_ID) return;

    const element = googleBtnRef.current;
    const googleId = getGoogleId();
    if (!element || !googleId) return;

    googleId.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => googleHandlerRef.current(response.credential),
      auto_select: false,
    });

    let lastWidth = 0;

    const draw = () => {
      const width = Math.min(400, Math.max(200, Math.round(element.clientWidth)));
      if (width === lastWidth) return;
      lastWidth = width;

      element.innerHTML = "";
      googleId.renderButton(element, {
        type: "standard",
        theme: "outline",
        size: "large",
        shape: "pill",
        text: "signup_with",
        logo_alignment: "left",
        width,
      });
      setGoogleReady(true);
    };

    draw();

    // Redraw if the card changes size (rotating the phone, resizing the window)
    let timer = 0;
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 150);
    });
    observer.observe(element);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [gsiLoaded]);

  const handleGooglePlaceholder = () => {
    setError(
      GOOGLE_CLIENT_ID
        ? "Google is still loading. Please try again in a moment."
        : "Google sign-up is not set up yet."
    );
  };

  return (
    <GuestOnly>
    {GOOGLE_CLIENT_ID && (
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setGsiLoaded(true)}
      />
    )}

    <div className="signup-page">
      <form className="signup-card" onSubmit={handleSignup}>

        {/* Ongoing animated decoration: maths symbols, C tokens and sine waves */}
        <div className="signup-deco" aria-hidden="true">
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

          <svg className="signup-wave signup-wave-a" viewBox="0 0 800 60" preserveAspectRatio="none">
            <path d="M0 30 Q50 0 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30" />
          </svg>
          <svg className="signup-wave signup-wave-b" viewBox="0 0 800 60" preserveAspectRatio="none">
            <path d="M0 30 Q50 60 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30" />
          </svg>
        </div>

        <div className="signup-content">
          {/* SIMS NIMCET brand bar */}
          <div className="signup-brandbar" aria-hidden="true">
            <span className="signup-orbit">
              ∑
              <i>
                <b>π</b>
              </i>
              <i>
                <b>{"{ }"}</b>
              </i>
            </span>

            <span className="signup-brandtext">
              <strong>SIMS NIMCET</strong>
              <code className="signup-typed">
                <span>printf(&quot;SIMS NIMCET&quot;);</span>
              </code>
            </span>
          </div>

          <h2 className="signup-title">Sign up</h2>

          {/* Email verification */}
          <div className="signup-field">
            <label htmlFor="signup-email">Email address</label>

            <div className="signup-email-row">
              <input
                id="signup-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                disabled={emailVerified || loading}
                autoComplete="email"
                required
              />

              <button
                type="button"
                className={`signup-verify-btn ${
                  emailVerified ? "verified" : ""
                }`}
                onClick={
                  emailVerified
                    ? undefined
                    : otpSent
                      ? handleVerifyOTP
                      : handleSendOTP
                }
                disabled={
                  loading ||
                  emailVerified ||
                  (!otpSent && waitingForSameEmail)
                }
              >
                {activeAction === "otp" || activeAction === "verify"
                  ? "Please wait..."
                  : emailVerified
                    ? "Verified ✓"
                    : otpSent
                      ? "Verify OTP"
                      : waitingForSameEmail
                        ? `Wait ${secondsLeft}s`
                        : "Send OTP"}
              </button>
            </div>
          </div>

          {/* OTP input */}
          {otpSent && (
            <div className="signup-field">
              <label htmlFor="signup-otp">Enter OTP</label>

              <input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                placeholder="Enter the OTP sent to your email"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                maxLength={6}
                autoComplete="one-time-code"
                disabled={loading}
                required
              />

              {secondsLeft > 0 ? (
                <div className="signup-timer" role="timer">
                  <span>
                    Resend OTP in <b>{formatTime(secondsLeft)}</b>
                  </span>
                  <i aria-hidden="true">
                    <em
                      style={{
                        transform: `scaleX(${secondsLeft / RESEND_SECONDS})`,
                      }}
                    />
                  </i>
                </div>
              ) : (
                <button
                  type="button"
                  className="signup-resend"
                  onClick={handleSendOTP}
                  disabled={loading}
                >
                  Resend OTP
                </button>
              )}
            </div>
          )}

          {emailVerified && (
            <p className="signup-verified-message">
              ✓ Your email address has been verified.
            </p>
          )}

          {/* Phone Number */}
          <div className="signup-field">
            <label htmlFor="signup-phone">Phone number</label>
            <input
              id="signup-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={phoneNumber}
              onChange={(e) =>
                setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              autoComplete="tel"
              disabled={loading}
              required
            />
          </div>

          {/* Password */}
          <div className="signup-field">
            <label htmlFor="signup-password">Password</label>

            <div className="signup-password-wrapper">
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                placeholder="Create a password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                disabled={loading}
                required
              />

              <button
                type="button"
                className="signup-show-password"
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <span className="signup-hint">
              Use at least 8 characters.
            </span>
          </div>

          {/* Confirm password */}
          <div className="signup-field">
            <label htmlFor="signup-confirm-password">
              Confirm password
            </label>

            <input
              id="signup-confirm-password"
              type={showPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              disabled={loading}
              required
            />
          </div>

          {/* Messages */}
          {error && (
            <div className="signup-alert error" role="alert">
              <span>{error}</span>
              {alreadyRegistered && (
                <>
                  {" "}
                  <Link
                    href="/auth/login"
                    style={{ fontWeight: 700, textDecoration: "underline" }}
                  >
                    Go to Login →
                  </Link>
                </>
              )}
            </div>
          )}

          {message && (
            <div className="signup-alert success">{message}</div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="signup-submit"
            disabled={loading || !emailVerified}
          >
            {activeAction === "signup"
              ? "Creating account..."
              : "Create Account"}
          </button>

          <div className="signup-divider">
            <span>or</span>
          </div>

          {/* Official Google button (rendered by Google) */}
          <div
            ref={googleBtnRef}
            className={`signup-google-slot${googleReady ? "" : " is-hidden"}${
              loading ? " is-disabled" : ""
            }`}
          />

          {/* Shown until Google's button is ready (or if no client ID is set) */}
          {!googleReady && (
            <button
              type="button"
              className="signup-google"
              onClick={handleGooglePlaceholder}
              disabled={loading}
            >
              <span className="google-symbol" aria-hidden="true">
                G
              </span>
              Sign up with Google
            </button>
          )}

          <p className="signup-login-link">
            Already have an account?{" "}
            <a href="/auth/login">Log in</a>
          </p>
        </div>
      </form>
    </div>
    </GuestOnly>
  );
}
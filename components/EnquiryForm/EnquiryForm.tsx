"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import "./EnquiryForm.css";

/* ------------------------------------------------------------------ */
/* Edit your details here                                              */
/* ------------------------------------------------------------------ */

/* Next.js route that sends the enquiry to your email (see route.ts).
   If you send it from your Django backend instead, use that URL here. */
const ENQUIRY_ENDPOINT = "/api/enquiry/";

const PHONE_DISPLAY = "+91 89622 40300";
const PHONE_LINK = "tel:+918962240300";
const WHATSAPP_NUMBER = "918962240300"; // country code + number, no + or spaces
const INSTAGRAM_MAIN_URL = "https://www.instagram.com/sims.raipur/";
const INSTAGRAM_TECH_URL = "https://www.instagram.com/simsraipurtech/";
const EMAIL = "simsraipurnet@gmail.com";
const HOURS = "Monday to Saturday, 08:30 – 19:00";

const ADDRESS =
  "Ward No. 40, Shanti Vihar Colony, H. No. 1334, near Swami Vivekananda School, Daganiya, Ramkund, Raipur, Chhattisgarh 492013";

/* What Google Maps searches for. Replace it with your exact Google Maps
   place name or "latitude,longitude" if the pin is not exactly right. */
const MAP_QUERY =
  "SIMS Raipur, Shanti Vihar Colony, Daganiya, Ramkund, Raipur, Chhattisgarh 492013";

const MAP_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&output=embed`;
const MAP_OPEN_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;

const COURSES = [
  "NIMCET 2027",
  "CSIR NET/JRF (Maths)",
  "GATE",
  "IIT-JAM",
  "CG SET",
  "Assistant Professor (AP)",
  "MSc",
  "BSc",
  "Other",
];

/* Decorative background symbols. Fixed values (no Math.random) so the server
   and the browser render identical markup and Next.js has no hydration mismatch. */
const floaters: Array<{ s: string; x: number; y: number; size: number; delay: number; code?: boolean }> = [
  { s: "π", x: 3, y: 6, size: 38, delay: 0 },
  { s: "#include", x: 26, y: 3, size: 15, delay: 1.3, code: true },
  { s: "∑", x: 52, y: 7, size: 34, delay: 2.1 },
  { s: "{ }", x: 76, y: 4, size: 24, delay: 0.6, code: true },
  { s: "∫", x: 94, y: 13, size: 40, delay: 1.7 },
  { s: "printf()", x: 3, y: 42, size: 15, delay: 2.5, code: true },
  { s: "θ", x: 96, y: 40, size: 34, delay: 0.8 },
  { s: "i++", x: 2, y: 68, size: 17, delay: 1.5, code: true },
  { s: "√x", x: 94, y: 68, size: 30, delay: 2.3 },
  { s: "Δ", x: 6, y: 92, size: 32, delay: 0.4 },
  { s: "&&", x: 42, y: 96, size: 18, delay: 1.9, code: true },
  { s: "x²", x: 68, y: 94, size: 30, delay: 1.1 },
  { s: "return 0;", x: 86, y: 97, size: 14, delay: 2.7, code: true },
];

/* ---------- Error messages ----------
   Servers can send errors in many shapes, for example { "detail": "..." },
   { "email": ["..."] } or { "message": "..." }. This reads all of them so the
   real reason is shown instead of a generic message. */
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
  if (status === 404) return "This service was not found. Please contact us by phone or WhatsApp.";
  if (status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  if (status >= 500) return "The server had a problem. Please try again shortly or contact us by phone.";
  return `Request failed (${status}). Please try again.`;
}

async function postEnquiry(payload: object): Promise<{ message?: string }> {
  let response: Response;

  try {
    response = await fetch(ENQUIRY_ENDPOINT, {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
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

  return data as { message?: string };
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function ContactIcon({ name }: { name: "call" | "whatsapp" | "mail" | "instagram" }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "eq-icon-svg",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  const phonePath =
    "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z";

  if (name === "call") {
    return (
      <svg {...common}>
        <path d={phonePath} />
      </svg>
    );
  }

  if (name === "mail") {
    return (
      <svg {...common}>
        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
        <polyline points="22,6 12,13 2,6" />
      </svg>
    );
  }

  if (name === "instagram") {
    return (
      <svg {...common}>
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      <g transform="translate(6.6 6.4) scale(0.5)">
        <path d={phonePath} />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type Status = "idle" | "sending" | "sent";

export default function EnquiryForm() {
  const sectionRef = useRef<HTMLElement | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [course, setCourse] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // hidden field: real people leave it empty

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [sentName, setSentName] = useState("");

  const sending = status === "sending";

  useEffect(() => {
    let active = true;
    fetch("/api/auth/user/", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const user = data?.user || data;
        if (!active || !user) return;
        const fullName =
          [user.first_name, user.last_name].filter(Boolean).join(" ").trim() ||
          user.username ||
          "";
        if (fullName) setName((prev) => prev || fullName);
        if (user.phone_number) setPhone((prev) => prev || user.phone_number);
        if (user.email) setEmail((prev) => prev || user.email);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  /* WhatsApp link with a ready-made message that uses what the person has typed */
  const whatsappText = `Hello SIMS Raipur, I would like to enquire about ${
    course || "your courses"
  }.${name.trim() ? ` My name is ${name.trim()}.` : ""}`;
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(whatsappText)}`;

  /* Scroll reveal: plays every time a block scrolls into view and resets
     when it leaves, so it repeats when you scroll up and down. */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const targets = section.querySelectorAll<HTMLElement>("[data-reveal]");

    // Content stays visible unless JS is ready to animate it
    section.classList.add("eq-js-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (sending) return;

    setError("");

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const phoneDigits = phone.replace(/\D/g, "");

    if (cleanName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      setError("Please enter a valid phone number (10 digits).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!course) {
      setError("Please choose the course you are interested in.");
      return;
    }

    setStatus("sending");

    try {
      await postEnquiry({
        name: cleanName,
        phone: phone.trim(),
        email: cleanEmail,
        course,
        message: message.trim(),
        website, // honeypot
      });

      setSentName(cleanName);
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Unable to send your enquiry.");
    }
  };

  const resetForm = () => {
    setName("");
    setPhone("");
    setEmail("");
    setCourse("");
    setMessage("");
    setWebsite("");
    setError("");
    setStatus("idle");
  };

  return (
    <section ref={sectionRef} className="enquiry" id="enquiry">
      {/* Decorative maths + C layer (behind the content) */}
      <div className="eq-bg" aria-hidden="true">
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
      </div>

      <div className="eq-container">
        {/* ---------- Heading ---------- */}
        <div className="eq-reveal" data-reveal>
          <div className="eq-heading">
            <span className="eq-eyebrow">ENQUIRY</span>

            <h2>
              Have a question? <span>Ask us.</span>
            </h2>

            <p>
              Fill in the form and we will get your enquiry by email, or reach
              us right away by call or WhatsApp.
            </p>
          </div>
        </div>

        <div className="eq-main">
          {/* ---------- Form ---------- */}
          <div className="eq-reveal eq-reveal-left" data-reveal>
            <div className="eq-card">
              {/* sine waves sliding along the bottom of the card */}
              <div className="eq-card-deco" aria-hidden="true">
                <svg className="eq-wave eq-wave-a" viewBox="0 0 800 60" preserveAspectRatio="none">
                  <path d="M0 30 Q50 0 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30" />
                </svg>
                <svg className="eq-wave eq-wave-b" viewBox="0 0 800 60" preserveAspectRatio="none">
                  <path d="M0 30 Q50 60 100 30 T200 30 T300 30 T400 30 T500 30 T600 30 T700 30 T800 30" />
                </svg>
              </div>

              <div className="eq-card-content">
                {status === "sent" ? (
                  <div className="eq-sent" role="status">
                    <span className="eq-sent-badge" aria-hidden="true">
                      ✓
                    </span>

                    <h3>Enquiry sent</h3>

                    <p>
                      Thank you, {sentName}. We have received your enquiry and
                      will contact you soon. For a faster reply you can also
                      call or message us on WhatsApp.
                    </p>

                    <code aria-hidden="true">return 0;</code>

                    <div className="eq-sent-actions">
                      <button type="button" className="eq-button" onClick={resetForm}>
                        Send another enquiry
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="eq-card-head">
                      <h3>Send an enquiry</h3>
                      <code className="eq-typed" aria-hidden="true">
                        <span>send(enquiry);</span>
                      </code>
                    </div>

                    <div className="eq-field">
                      <label htmlFor="eq-name">
                        Full name
                        <small aria-hidden="true">char name[50];</small>
                      </label>
                      <input
                        id="eq-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          setError("");
                        }}
                        autoComplete="name"
                        maxLength={80}
                        disabled={sending}
                        required
                      />
                    </div>

                    <div className="eq-row">
                      <div className="eq-field">
                        <label htmlFor="eq-phone">
                          Phone
                          <small aria-hidden="true">long phone;</small>
                        </label>
                        <input
                          id="eq-phone"
                          type="tel"
                          inputMode="tel"
                          placeholder="e.g. 93401 38914"
                          value={phone}
                          onChange={(e) => {
                            setPhone(e.target.value.replace(/[^\d+\s-]/g, ""));
                            setError("");
                          }}
                          autoComplete="tel"
                          maxLength={20}
                          disabled={sending}
                          required
                        />
                      </div>

                      <div className="eq-field">
                        <label htmlFor="eq-email">
                          Email
                          <small aria-hidden="true">char *email;</small>
                        </label>
                        <input
                          id="eq-email"
                          type="email"
                          placeholder="Enter your email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setError("");
                          }}
                          autoComplete="email"
                          maxLength={254}
                          disabled={sending}
                          required
                        />
                      </div>
                    </div>

                    <div className="eq-field">
                      <label htmlFor="eq-course">
                        Course
                        <small aria-hidden="true">enum course;</small>
                      </label>
                      <select
                        id="eq-course"
                        value={course}
                        onChange={(e) => {
                          setCourse(e.target.value);
                          setError("");
                        }}
                        disabled={sending}
                        required
                      >
                        <option value="">Select a course</option>
                        {COURSES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="eq-field">
                      <label htmlFor="eq-message">
                        Message <span className="eq-optional">(optional)</span>
                        <small aria-hidden="true">char msg[1000];</small>
                      </label>
                      <textarea
                        id="eq-message"
                        rows={4}
                        placeholder="Tell us what you would like to know"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        maxLength={1000}
                        disabled={sending}
                      />
                    </div>

                    {/* Hidden spam trap. People never see or fill this. */}
                    <div className="eq-hp" aria-hidden="true">
                      <label htmlFor="eq-website">Website</label>
                      <input
                        id="eq-website"
                        type="text"
                        name="website"
                        tabIndex={-1}
                        autoComplete="off"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                      />
                    </div>

                    {error && (
                      <div className="eq-alert" role="alert">
                        {error}
                      </div>
                    )}

                    <button type="submit" className="eq-submit" disabled={sending}>
                      {sending ? "Sending..." : "Send enquiry"}
                    </button>

                    <p className="eq-note">
                      We use your details only to reply to this enquiry.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* ---------- Call / WhatsApp / Email ---------- */}
          <div className="eq-reveal eq-reveal-right" data-reveal>
            <div className="eq-contact">
              <h3>Prefer to talk?</h3>
              <p className="eq-contact-lead">
                Reach us directly. {HOURS}.
              </p>

              <ul className="eq-options">
                <li style={{ "--i": 0 } as CSSProperties}>
                  <a href={PHONE_LINK} className="eq-option">
                    <span className="eq-option-icon">
                      <ContactIcon name="call" />
                    </span>
                    <span className="eq-option-text">
                      <strong>Call us</strong>
                      <small>{PHONE_DISPLAY}</small>
                    </span>
                    <span className="eq-option-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>

                <li style={{ "--i": 1 } as CSSProperties}>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="eq-option eq-option-whatsapp"
                  >
                    <span className="eq-option-icon">
                      <ContactIcon name="whatsapp" />
                    </span>
                    <span className="eq-option-text">
                      <strong>WhatsApp us</strong>
                      <small>
                        {course ? `Ask about ${course}` : "Start a chat with a ready message"}
                      </small>
                    </span>
                    <span className="eq-option-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>

                <li style={{ "--i": 2 } as CSSProperties}>
                  <a href={`mailto:${EMAIL}`} className="eq-option">
                    <span className="eq-option-icon">
                      <ContactIcon name="mail" />
                    </span>
                    <span className="eq-option-text">
                      <strong>Email us</strong>
                      <small>{EMAIL}</small>
                    </span>
                    <span className="eq-option-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>

                <li style={{ "--i": 3 } as CSSProperties}>
                  <a
                    href={INSTAGRAM_MAIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="eq-option"
                  >
                    <span className="eq-option-icon">
                      <ContactIcon name="instagram" />
                    </span>
                    <span className="eq-option-text">
                      <strong>Instagram (SIMS)</strong>
                      <small>@sims.raipur</small>
                    </span>
                    <span className="eq-option-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>

                <li style={{ "--i": 4 } as CSSProperties}>
                  <a
                    href={INSTAGRAM_TECH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="eq-option"
                  >
                    <span className="eq-option-icon">
                      <ContactIcon name="instagram" />
                    </span>
                    <span className="eq-option-text">
                      <strong>Instagram (Tech)</strong>
                      <small>@simsraipurtech</small>
                    </span>
                    <span className="eq-option-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>
              </ul>

              <code className="eq-code" aria-hidden="true">
                call(); // or whatsapp();
              </code>
            </div>
          </div>
        </div>

        {/* ---------- Location ---------- */}
        <div className="eq-reveal" data-reveal>
          <div className="eq-location">
            <div className="eq-map">
              <iframe
                title="SIMS Raipur location on Google Maps"
                src={MAP_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            <div className="eq-address">
              <span className="eq-eyebrow">FIND US</span>
              <h3>Visit our institute</h3>

              <p className="eq-address-text">{ADDRESS}</p>
              <p className="eq-address-hours">{HOURS}</p>

              <a
                href={MAP_OPEN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="eq-button"
              >
                Open in Google Maps
                <span aria-hidden="true">↗</span>
              </a>

              <code className="eq-code" aria-hidden="true">
                goto(&quot;Raipur&quot;);
              </code>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
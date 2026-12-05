"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import "./AboutSIMS.css";

/* ------------------------------------------------------------------ */
/* Edit your details here                                              */
/* ------------------------------------------------------------------ */

const WEBSITE_URL = "https://simsedu.in/";
const WEBSITE_LABEL = "simsedu.in";

const ADDRESS =
  "Ward No. 40, Shanti Vihar Colony, H. No. 1334, near Swami Vivekananda School, Daganiya, Ramkund, Raipur, Chhattisgarh 492013";

/* What Google Maps searches for. Replace it with your exact Google Maps
   place name or "latitude,longitude" if the pin is not exactly right. */
const MAP_QUERY =
  "SIMS Raipur, Shanti Vihar Colony, Daganiya, Ramkund, Raipur, Chhattisgarh 492013";

const MAP_EMBED_URL = `https://www.google.com/maps?q=${encodeURIComponent(MAP_QUERY)}&output=embed`;
const MAP_OPEN_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(MAP_QUERY)}`;

const PHONE_DISPLAY = "+91 93401 38914";
const PHONE_LINK = "tel:+919340138914";
const EMAIL = "simsraipurnet@gmail.com";
const HOURS = "Monday to Saturday, 08:30 – 19:00";

const DEFAULT_NOTE =
  "Taught by experienced faculty, with study material, books and solution papers.";

type FruitVariant = "apple" | "orange" | "feature";

interface Fruit {
  id: string;
  /** Short text shown on the fruit */
  code: string;
  /** Full course name */
  name: string;
  note: string;
  /** Fruit width as a percentage of the tree width */
  size: number;
  variant: FruitVariant;
}

const fruits: Fruit[] = [
  {
    id: "nimcet",
    code: "NIMCET",
    name: "NIMCET 2027 (new batch)",
    note: "New batch coming soon. Start your journey towards NIT with SIMS Raipur.",
    size: 18.5,
    variant: "feature",
  },
  {
    id: "net",
    code: "NET",
    name: "CSIR NET/JRF (Maths)",
    note: "The first institute in Raipur to offer CSIR NET/JRF (Maths) coaching classes.",
    size: 15.5,
    variant: "apple",
  },
  {
    id: "gate",
    code: "GATE",
    name: "GATE",
    note: DEFAULT_NOTE,
    size: 15.5,
    variant: "orange",
  },
  {
    id: "jam",
    code: "JAM",
    name: "IIT-JAM",
    note: DEFAULT_NOTE,
    size: 15.5,
    variant: "orange",
  },
  {
    id: "set",
    code: "SET",
    name: "CG SET",
    note: DEFAULT_NOTE,
    size: 15.5,
    variant: "apple",
  },
  {
    id: "ap",
    code: "AP",
    name: "Assistant Professor (AP)",
    note: DEFAULT_NOTE,
    size: 15.5,
    variant: "apple",
  },
  {
    id: "msc",
    code: "MSc",
    name: "MSc",
    note: DEFAULT_NOTE,
    size: 15.5,
    variant: "orange",
  },
  {
    id: "bsc",
    code: "BSc",
    name: "BSc",
    note: DEFAULT_NOTE,
    size: 15.5,
    variant: "apple",
  },
];

/* The courses sit on a ring around the logo. Everything below is a percentage
   of the (square) tree area, so the layout scales to any screen size. */
const RING_RADIUS = 38;
const LOGO_RADIUS = 21;

const round = (value: number) => Number(value.toFixed(2));

const placedFruits = fruits.map((fruit, index) => {
  const angle = ((-90 + index * (360 / fruits.length)) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  return {
    ...fruit,
    left: round(50 + RING_RADIUS * cos),
    top: round(50 + RING_RADIUS * sin),
    // the line from the logo to the fruit
    x1: round(50 + LOGO_RADIUS * cos),
    y1: round(50 + LOGO_RADIUS * sin),
    x2: round(50 + (RING_RADIUS - fruit.size / 2) * cos),
    y2: round(50 + (RING_RADIUS - fruit.size / 2) * sin),
  };
});

/* Math symbols that circle the logo */
const orbitSymbols = ["π", "∑", "∫", "√"];

const services = [
  "Experienced faculty",
  "Study material and books",
  "Solution papers",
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

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface AboutSimsProps {
  /** Path of your logo inside /public */
  logoSrc?: string;
}

export default function AboutSIMS({
  logoSrc = "/images/sims-logo.png",
}: AboutSimsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  const [logoFailed, setLogoFailed] = useState(false);
  const [selectedId, setSelectedId] = useState(fruits[1].id);

  const selected = fruits.find((fruit) => fruit.id === selectedId) ?? fruits[0];

  /* Scroll reveal: plays every time a block scrolls into view and resets
     when it leaves, so it repeats when you scroll up and down. */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const targets = section.querySelectorAll<HTMLElement>("[data-reveal]");

    // Content stays visible unless JS is ready to animate it
    section.classList.add("ab-js-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          entry.target.classList.toggle("is-visible", entry.isIntersecting);
        });
      },
      { threshold: 0.05, rootMargin: "20px 0px -10px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const stats = [
    { value: "2019", label: "Founded" },
    { value: "1st", label: "in Raipur for CSIR NET/JRF (Maths)" },
    { value: String(fruits.length).padStart(2, "0"), label: "Courses" },
  ];

  return (
    <section ref={sectionRef} className="about-sims" id="about">
      {/* Decorative maths + C layer (behind the content) */}
      <div className="ab-bg" aria-hidden="true">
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

      <div className="ab-container">
        {/* ---------- Heading ---------- */}
        <div className="ab-reveal" data-reveal>
          <div className="ab-heading">
            <span className="ab-eyebrow">ABOUT US</span>

            <h2>
              About <span>SIMS Raipur</span>
            </h2>

            <p>Sigma Institute of Mathematical Science</p>
          </div>
        </div>

        {/* ---------- About + courses tree ---------- */}
        <div className="ab-main">
          {/* About */}
          <div className="ab-reveal ab-reveal-left" data-reveal>
            <div className="ab-about">
              <div className="ab-logo-row">
                {logoFailed ? (
                  <span className="ab-logo-fallback" aria-hidden="true">
                    ∑
                  </span>
                ) : (
                  <Image
                    src={logoSrc}
                    alt="SIMS Raipur logo"
                    width={84}
                    height={84}
                    className="ab-logo"
                    onError={() => setLogoFailed(true)}
                  />
                )}

                <div className="ab-logo-text">
                  <strong>SIMS Raipur</strong>
                  <code aria-hidden="true">int founded = 2019;</code>
                </div>
              </div>

              <p>
                SIMS Raipur (Sigma Institute of Mathematical Science) is an
                educational institute founded in 2019 by Pappu Kumar Nishad
                and Anurag Verma, specialising in mathematics coaching for
                competitive exams. It is noted as the first institute in
                Raipur, Chhattisgarh, to provide CSIR NET/JRF (Maths) coaching
                classes.
              </p>

              <p>
                The institute prepares students for CSIR NET/JRF, GATE,
                IIT-JAM, CG SET and Assistant Professor (AP) posts, and also
                offers coaching for MSc and BSc students.
              </p>

              <ul className="ab-services">
                {services.map((service) => (
                  <li key={service}>
                    <span aria-hidden="true">✓</span>
                    {service}
                  </li>
                ))}
              </ul>

              <div className="ab-stats">
                {stats.map((stat) => (
                  <div key={stat.label} className="ab-stat">
                    <strong>{stat.value}</strong>
                    <span>{stat.label}</span>
                  </div>
                ))}
              </div>

              <a
                href={WEBSITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="ab-button"
              >
                Visit our main website
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* Courses tree */}
          <div className="ab-reveal ab-reveal-right" data-reveal>
            <div className="ab-tree-card">
              <div className="ab-tree-head">
                <h3>Courses we offer</h3>
                <code aria-hidden="true">struct SIMS {"{"} Course *course[{fruits.length}]; {"}"};</code>
              </div>

              <div className="ab-tree">
                {/* orbit ring and the lines from the logo to each course */}
                <svg className="ab-tree-svg" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r={RING_RADIUS}
                    fill="none"
                    stroke="rgba(23,23,23,0.35)"
                    strokeWidth="0.5"
                    strokeDasharray="1.2 1.6"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={LOGO_RADIUS + 3.5}
                    fill="none"
                    stroke="rgba(166,64,0,0.45)"
                    strokeWidth="0.5"
                  />
                  {placedFruits.map((fruit) => (
                    <g key={fruit.id}>
                      <line
                        x1={fruit.x1}
                        y1={fruit.y1}
                        x2={fruit.x2}
                        y2={fruit.y2}
                        stroke="#171717"
                        strokeWidth="0.7"
                        strokeLinecap="round"
                      />
                      <circle cx={fruit.x1} cy={fruit.y1} r="1" fill="#171717" />
                    </g>
                  ))}
                </svg>

                {/* math symbols circling the logo */}
                <div className="ab-orbit" aria-hidden="true">
                  {orbitSymbols.map((symbol, index) => (
                    <span key={symbol} style={{ "--a": `${index * 90}deg` } as CSSProperties}>
                      <i>
                        <b>{symbol}</b>
                      </i>
                    </span>
                  ))}
                </div>

                {/* the SIMS tree logo in the middle */}
                <div className="ab-center">
                  {logoFailed ? (
                    <span className="ab-center-fallback" aria-hidden="true">
                      ∑
                    </span>
                  ) : (
                    <Image
                      src={logoSrc}
                      alt="SIMS Raipur tree logo"
                      width={256}
                      height={256}
                      sizes="(max-width: 640px) 45vw, 240px"
                      className="ab-center-logo"
                      onError={() => setLogoFailed(true)}
                    />
                  )}
                </div>

                {/* the courses, around the logo */}
                {placedFruits.map((fruit, index) => (
                  <button
                    key={fruit.id}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    className={`ab-fruit ab-${fruit.variant}${
                      selectedId === fruit.id ? " is-selected" : ""
                    }`}
                    data-name={fruit.name}
                    onClick={() => setSelectedId(fruit.id)}
                    style={
                      {
                        left: `${fruit.left}%`,
                        top: `${fruit.top}%`,
                        width: `${fruit.size}%`,
                        "--i": index,
                      } as CSSProperties
                    }
                  >
                    <span className="ab-fruit-pop">
                      <span className="ab-fruit-swing">
                        <span className="ab-fruit-body">{fruit.code}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              {/* selected course */}
              <div className="ab-selected" aria-live="polite" key={selected.id}>
                <code aria-hidden="true">course = &quot;{selected.code}&quot;;</code>
                <strong>{selected.name}</strong>
                <p>{selected.note}</p>
              </div>

              {/* same courses as a list (also works with keyboard and screen readers) */}
              <ul className="ab-legend" aria-label="Courses">
                {fruits.map((fruit) => (
                  <li key={fruit.id}>
                    <button
                      type="button"
                      className={selectedId === fruit.id ? "is-selected" : undefined}
                      aria-pressed={selectedId === fruit.id}
                      onClick={() => setSelectedId(fruit.id)}
                    >
                      {fruit.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ---------- Location ---------- */}
        <div className="ab-reveal" data-reveal>
          <div className="ab-location">
            <div className="ab-map">
              <iframe
                title="SIMS Raipur location on Google Maps"
                src={MAP_EMBED_URL}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>

            <div className="ab-contact">
              <span className="ab-eyebrow">FIND US</span>
              <h3>Our location</h3>

              <ul className="ab-contact-list">
                <li>
                  <span className="ab-contact-icon" aria-hidden="true">
                    ⌖
                  </span>
                  <span>{ADDRESS}</span>
                </li>
                <li>
                  <span className="ab-contact-icon" aria-hidden="true">
                    ☎
                  </span>
                  <a href={PHONE_LINK}>{PHONE_DISPLAY}</a>
                </li>
                <li>
                  <span className="ab-contact-icon" aria-hidden="true">
                    @
                  </span>
                  <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
                </li>
                <li>
                  <span className="ab-contact-icon" aria-hidden="true">
                    ◷
                  </span>
                  <span>{HOURS}</span>
                </li>
              </ul>

              <div className="ab-actions">
                <a
                  href={MAP_OPEN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ab-button"
                >
                  Open in Google Maps
                  <span aria-hidden="true">↗</span>
                </a>

                <a
                  href={WEBSITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ab-button ab-button-light"
                >
                  {WEBSITE_LABEL}
                  <span aria-hidden="true">↗</span>
                </a>
              </div>

              <code className="ab-code" aria-hidden="true">
                goto(&quot;Raipur&quot;);
              </code>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
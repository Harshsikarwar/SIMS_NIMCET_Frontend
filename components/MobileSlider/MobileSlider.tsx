"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import "./MobileSlider.css";

interface MobileSliderControlsProps {
  trackRef: RefObject<HTMLElement | null>;
  count: number;
  label: string;
  resetKey?: string | number;
  /** Time each slide stays visible during mobile auto-slide, in ms. */
  autoplayMs?: number;
}

/**
 * Mobile-only (<=640px) slider pagination dots and prev/next buttons
 * paired with a `.mobile-slider-track` horizontal scroll-snap container.
 */
export default function MobileSliderControls({
  trackRef,
  count,
  label,
  resetKey,
  autoplayMs = 3500,
}: MobileSliderControlsProps) {
  const navRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const scrollToSlide = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const track = trackRef.current;
      if (!track || count <= 0) return;
      const clamped = ((index % count) + count) % count;
      const target = track.children[clamped] as HTMLElement | undefined;
      if (!target) return;

      const paddingLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      track.scrollTo({
        left: Math.max(0, target.offsetLeft - paddingLeft),
        behavior,
      });
    },
    [trackRef, count],
  );

  useEffect(() => {
    const mobileMq = window.matchMedia("(max-width: 640px)");
    const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");

    setIsMobile(mobileMq.matches);
    setReducedMotion(motionMq.matches);

    const onMobileChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);

    mobileMq.addEventListener("change", onMobileChange);
    motionMq.addEventListener("change", onMotionChange);

    return () => {
      mobileMq.removeEventListener("change", onMobileChange);
      motionMq.removeEventListener("change", onMotionChange);
    };
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const updateActive = () => {
      const children = Array.from(track.children) as HTMLElement[];
      if (children.length === 0) return;

      if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) {
        setActive(children.length - 1);
        return;
      }

      const paddingLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      const scrollPos = track.scrollLeft + paddingLeft;

      let closest = 0;
      let minDiff = Infinity;
      children.forEach((child, i) => {
        const diff = Math.abs(child.offsetLeft - scrollPos);
        if (diff < minDiff) {
          minDiff = diff;
          closest = i;
        }
      });
      setActive(closest);
    };

    const pause = () => setPaused(true);
    const resume = () => setPaused(false);

    track.addEventListener("scroll", updateActive, { passive: true });
    track.addEventListener("touchstart", pause, { passive: true });
    track.addEventListener("touchend", resume, { passive: true });
    track.addEventListener("touchcancel", resume, { passive: true });
    track.addEventListener("pointerdown", pause);
    track.addEventListener("pointerup", resume);
    track.addEventListener("pointercancel", resume);
    track.addEventListener("mouseenter", pause);
    track.addEventListener("mouseleave", resume);
    window.addEventListener("resize", updateActive);
    updateActive();

    return () => {
      track.removeEventListener("scroll", updateActive);
      track.removeEventListener("touchstart", pause);
      track.removeEventListener("touchend", resume);
      track.removeEventListener("touchcancel", resume);
      track.removeEventListener("pointerdown", pause);
      track.removeEventListener("pointerup", resume);
      track.removeEventListener("pointercancel", resume);
      track.removeEventListener("mouseenter", pause);
      track.removeEventListener("mouseleave", resume);
      window.removeEventListener("resize", updateActive);
    };
  }, [trackRef, count]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.25 },
    );
    observer.observe(track);
    return () => observer.disconnect();
  }, [trackRef]);

  useEffect(() => {
    if (resetKey === undefined) return;
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({ left: 0, behavior: "auto" });
    setActive(0);
  }, [resetKey, trackRef]);

  const autoActive = isMobile && isVisible && !paused && !reducedMotion && count > 1;

  useEffect(() => {
    if (!autoActive) return;
    const id = window.setTimeout(() => {
      scrollToSlide((active + 1) % count);
    }, autoplayMs);
    return () => window.clearTimeout(id);
  }, [autoActive, active, count, autoplayMs, scrollToSlide]);

  if (count <= 1) return null;

  return (
    <div
      ref={navRef}
      className={`ms-nav${paused || !autoActive ? " is-paused" : ""}`}
      style={{ "--ms-t": `${autoplayMs}ms` } as CSSProperties}
      role="group"
      aria-label={`${label} slider controls`}
      onFocus={(e) => {
        if (e.target.matches(":focus-visible")) setPaused(true);
      }}
      onBlur={() => setPaused(false)}
    >
      <button
        type="button"
        className="ms-arrow"
        onClick={() => scrollToSlide(active - 1)}
        aria-label={`Previous ${label}`}
      >
        ‹
      </button>

      <div className="ms-dots">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={`${i}-${active === i ? "on" : "off"}`}
            type="button"
            className={`ms-dot${active === i ? " is-active" : ""}`}
            onClick={() => scrollToSlide(i)}
            aria-label={`Go to ${label} ${i + 1} of ${count}`}
            aria-current={active === i ? "true" : undefined}
          />
        ))}
      </div>

      <button
        type="button"
        className="ms-arrow"
        onClick={() => scrollToSlide(active + 1)}
        aria-label={`Next ${label}`}
      >
        ›
      </button>
    </div>
  );
}

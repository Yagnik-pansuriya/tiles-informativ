"use client";

import { useEffect, useEffectEvent, type RefObject } from "react";

/**
 * Reports how far a tall section has been scrolled through, 0 → 1, while its sticky child
 * stays on screen. Native scrolling only: nothing is pinned or hijacked, we just read the
 * section's position once per frame while the page scrolls.
 *
 * mode "sticky": 0 when the section top hits the viewport top, 1 when its bottom hits the viewport bottom.
 * mode "view":   0 when the section top enters at the bottom, 1 when its bottom leaves at the top.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void, mode: "sticky" | "view" = "sticky") {
  const report = useEffectEvent(onProgress);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = mode === "sticky" ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (r.height + vh);
      report(Math.min(1, Math.max(0, p)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref, mode]);
}

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

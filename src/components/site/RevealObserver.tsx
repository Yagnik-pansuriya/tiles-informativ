"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    __revealReady?: boolean;
  }
}

// Adds data-in to [data-reveal] elements as they scroll into view (see globals.css),
// and drives the pointer glow on .spotlight cards.
// Watches the DOM so content added by client navigation is picked up too.
export default function RevealObserver() {
  useEffect(() => {
    window.__revealReady = true;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-in", "");
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );

    const scan = (root: ParentNode) =>
      root.querySelectorAll<HTMLElement>("[data-reveal]:not([data-in])").forEach((el) => io.observe(el));
    // First scan once the browser is idle, i.e. after React has hydrated the streamed page,
    // so data-in is never added to an element that is still waiting to hydrate.
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
    const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
    const first = idle(() => scan(document), { timeout: 800 });

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) m.addedNodes.forEach((n) => n instanceof HTMLElement && (n.matches("[data-reveal]") ? io.observe(n) : scan(n)));
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Feeds the pointer position to .spotlight cards (radial glow follows the mouse).
    const onPointer = (e: PointerEvent) => {
      const card = e.target instanceof Element ? e.target.closest<HTMLElement>(".spotlight") : null;
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    return () => {
      cancelIdle(first);
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return null;
}

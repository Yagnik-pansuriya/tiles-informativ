"use client";

import { useEffect, useRef, useState } from "react";
import { LogoMark } from "./Logo";

const KEY = "intro-seen";

// First-visit intro: the logo's water drop fills up while a counter runs, then the curtain lifts.
// Pure overlay (content is already rendered underneath); skipped for the rest of the session.
export default function Preloader({ siteName }: { siteName: string }) {
  const el = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (document.documentElement.classList.contains(KEY)) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 1500;
    const start = performance.now();
    let raf = 0;
    let timer = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setCount(Math.round((1 - Math.pow(1 - t, 3)) * 100));
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        el.current?.setAttribute("data-done", "");
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {}
        timer = window.setTimeout(() => document.documentElement.classList.add(KEY), 1200);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={el} className="preloader" aria-hidden>
      <div className="flex flex-col items-center">
        <div className="relative h-20 w-20">
          <LogoMark className="h-20 w-20 opacity-25" />
          <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(${100 - count}% 0 0 0)` }}>
            <LogoMark className="h-20 w-20" />
          </div>
        </div>
        <p className="mt-6 font-display text-3xl tracking-[0.25em]">{siteName.split(/\s+/)[0]?.toUpperCase()}</p>
        <div className="mt-6 h-px w-48 overflow-hidden bg-line">
          <div className="h-full bg-primary" style={{ width: `${count}%` }} />
        </div>
        <p className="mt-3 font-display text-sm tabular-nums text-muted">{String(count).padStart(3, "0")}%</p>
      </div>
    </div>
  );
}

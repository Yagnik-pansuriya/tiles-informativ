"use client";

import { useEffect, useRef } from "react";

// Two counter-running rows that speed up with scroll velocity and flip direction with scroll direction.
export default function Marquee({ items }: { items: string[] }) {
  const rows = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const offset = [0, 0];
    let dir = 1;
    let boost = 0;
    let lastY = window.scrollY;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      if (dy) dir = dy > 0 ? 1 : -1;
      boost += (Math.min(Math.abs(dy) * 0.9, 40) - boost) * 0.1;
      rows.current.forEach((row, i) => {
        if (!row) return;
        const half = row.scrollWidth / 2;
        offset[i] = (offset[i] + (i ? -1 : 1) * dir * (42 + boost * 22) * dt) % half;
        row.style.transform = `translate3d(${(offset[i] > 0 ? offset[i] - half : offset[i]).toFixed(1)}px,0,0) skewX(${(-dir * boost * 0.25).toFixed(2)}deg)`;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!items.length) return null;
  const row = [...items, ...items];

  return (
    <section className="relative overflow-hidden border-y border-line py-8 md:py-12" aria-label="Highlights">
      <ul className="sr-only">
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
      {[0, 1].map((r) => (
        <div key={r} ref={(el) => void (rows.current[r] = el)} className="flex w-max gap-10 whitespace-nowrap will-change-transform md:gap-14" aria-hidden>
          {row.map((item, i) => (
            <span key={i} className={`flex items-center gap-10 font-display text-4xl md:gap-14 md:text-7xl ${(i + r) % 2 ? "text-outline" : "text-fg/90"}`}>
              {item}
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-primary md:h-7 md:w-7" fill="currentColor">
                <path d="M12 2c2.6 3.6 4.5 6 4.5 8.4a4.5 4.5 0 1 1-9 0C7.5 8 9.4 5.6 12 2Z" />
              </svg>
            </span>
          ))}
        </div>
      ))}
    </section>
  );
}

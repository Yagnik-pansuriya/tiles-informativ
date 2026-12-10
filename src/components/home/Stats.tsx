"use client";

import { useEffect, useRef, useState } from "react";

// Shows the real value (SSR/SEO), then counts the numeric part up from 0 ("25+", "1200°C", "10 yr")
// and draws the ring once the stat scrolls into view.
function Stat({ value, label, index }: { value: string; label: string; index: number }) {
  const match = value.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(value);
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!ref.current) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const target = match ? parseFloat(match[2]) : 0;
        const decimals = match && match[2].includes(".") ? match[2].split(".")[1].length : 0;
        const start = performance.now();
        const tick = (now: number) => {
          const k = Math.min(1, (now - start) / 2000);
          const eased = 1 - Math.pow(1 - k, 4);
          setT(eased);
          if (match) setShown(`${match[1]}${(target * eased).toFixed(decimals)}${match[3]}`);
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const C = 2 * Math.PI * 46;
  return (
    <div ref={ref} className="spotlight group relative flex flex-col items-start overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50 p-7 md:p-9" data-reveal style={{ "--d": `${index * 100}ms` } as React.CSSProperties}>
      <svg viewBox="0 0 100 100" className="absolute -right-6 -top-6 h-32 w-32 -rotate-90 opacity-70" aria-hidden>
        <circle cx="50" cy="50" r="46" fill="none" stroke="var(--line)" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="46" fill="none" stroke="var(--primary)" strokeWidth="1.5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - t * (0.55 + index * 0.12))} />
      </svg>
      <span className="text-eyebrow text-muted">{String(index + 1).padStart(2, "0")}</span>
      <dt className="order-last mt-3 text-sm text-muted">{label}</dt>
      <dd className="mt-8 font-display text-5xl tabular-nums md:text-7xl" aria-label={value}>
        {shown}
      </dd>
    </div>
  );
}

export default function Stats({ stats }: { stats: { value: string; label: string }[] }) {
  if (!stats.length) return null;
  return (
    <section className="container-x py-20 md:py-28">
      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {stats.map((s, i) => (
          <Stat key={i} value={s.value} label={s.label} index={i} />
        ))}
      </dl>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

// Counts up the numeric part of each value ("25+", "1200°C", "10 yr") when visible.
function Counter({ value }: { value: string }) {
  const match = value.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(match ? `${match[1]}0${match[3]}` : value);

  useEffect(() => {
    if (!match || !ref.current) return;
    const target = parseFloat(match[2]);
    const decimals = match[2].includes(".") ? match[2].split(".")[1].length : 0;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / 1800);
        const eased = 1 - Math.pow(1 - t, 4);
        setShown(`${match[1]}${(target * eased).toFixed(decimals)}${match[3]}`);
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <span ref={ref} aria-label={value}>
      {shown}
    </span>
  );
}

export default function Stats({ stats }: { stats: { value: string; label: string }[] }) {
  if (!stats.length) return null;
  return (
    <section className="container-x py-16 md:py-20">
      <dl className="card grid grid-cols-2 gap-px overflow-hidden bg-line! md:grid-cols-4">
        {stats.map((s, i) => (
          <div
            key={i}
            className="flex flex-col bg-surface p-6 md:p-10"
            data-reveal
            style={{ "--d": `${i * 90}ms` } as React.CSSProperties}
          >
            <dt className="order-2 mt-2 text-sm text-muted">{s.label}</dt>
            <dd className="text-gradient font-display text-4xl font-semibold tabular-nums sm:text-5xl md:text-6xl">
              <Counter value={s.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

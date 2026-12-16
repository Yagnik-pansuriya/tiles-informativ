"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useScrollProgress } from "@/lib/use-scroll-progress";

type Milestone = { year: string; title: string; description: string; image: string };

// Scroll-driven timeline: a line draws itself down the page, each milestone lights up as the line
// reaches its dot (year fills in, card slides in from its side), and the current year sits large behind it.
export default function Journey({ items, iconStyle }: { items: Milestone[]; iconStyle?: React.CSSProperties }) {
  const ref = useRef<HTMLOListElement>(null);
  // Last milestone the line has reached, and the furthest one ever reached (cards stay revealed).
  const [active, setActive] = useState(-1);
  const [seen, setSeen] = useState(-1);

  useScrollProgress(
    ref,
    () => {
      const ol = ref.current;
      if (!ol) return;
      // The line's tip follows a reading point 60% down the viewport.
      const head = window.innerHeight * 0.6 - ol.getBoundingClientRect().top;
      ol.style.setProperty("--progress", String(Math.min(1, Math.max(0, head / ol.offsetHeight))));
      let reached = -1;
      ol.querySelectorAll<HTMLElement>(":scope > li").forEach((li, i) => {
        const dot = li.querySelector<HTMLElement>(".journey-dot");
        if (dot && head >= li.offsetTop + dot.offsetTop) reached = i;
      });
      setActive(reached);
      setSeen((s) => Math.max(s, reached));
    },
    "view",
  );

  const current = items[active]?.year;

  return (
    <ol ref={ref} className="journey relative mt-16 md:mt-24">
      <span aria-hidden className="absolute bottom-0 left-[1.1rem] top-0 w-px bg-line md:left-1/2" />
      <span aria-hidden className="journey-fill absolute bottom-0 left-[1.1rem] top-0 w-px bg-gradient-to-b from-primary/30 via-primary to-primary md:left-1/2" />
      <span aria-hidden className="journey-head absolute left-[1.1rem] md:left-1/2" />
      {/* Big year behind the timeline, swapped as each milestone is reached. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden md:block">
        <div className="sticky top-[28vh] flex justify-center overflow-hidden">
          {current && (
            <span key={current} className="journey-bg-year font-display leading-none">
              {current}
            </span>
          )}
        </div>
      </div>
      {items.map((m, i) => {
        const right = i % 2 === 1;
        return (
          <li
            key={m.year + m.title + i}
            className="journey-item relative grid pb-16 pl-14 last:pb-0 md:grid-cols-2 md:gap-28 md:pb-28 md:pl-0"
            data-side={right ? "right" : "left"}
            data-active={i <= active || undefined}
            data-seen={i <= seen || undefined}
          >
            <span aria-hidden className="journey-dot absolute left-[1.1rem] top-[1.9rem] md:left-1/2 md:top-12" />
            <div className={`relative ${right ? "md:col-start-2" : "md:text-right"}`}>
              <span aria-hidden className="journey-link absolute top-12 hidden h-px w-14 md:block" />
              <p className="journey-year font-display text-6xl leading-none md:text-8xl" data-year={m.year}>
                {m.year}
              </p>
              <div className={`journey-card mt-6 flex items-start gap-5 rounded-[var(--radius)] border border-line bg-surface/60 p-6 backdrop-blur-sm md:p-8 ${right ? "" : "md:flex-row-reverse"}`}>
                {m.image && (
                  <span className="journey-media rimg-icon relative shrink-0 overflow-hidden rounded-[var(--radius)] border border-line bg-bg p-2" style={iconStyle}>
                    <span className="relative block h-full w-full">
                      <Image src={m.image} alt="" fill sizes="160px" className="rimg-media" />
                    </span>
                  </span>
                )}
                <div>
                  <h3 className="font-display text-2xl md:text-3xl">{m.title}</h3>
                  {m.description && <p className="mt-3 whitespace-pre-line leading-relaxed text-muted">{m.description}</p>}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

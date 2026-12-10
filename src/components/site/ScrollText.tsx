"use client";

import { useRef, type ElementType } from "react";
import { useScrollProgress } from "@/lib/use-scroll-progress";

// Paragraph whose words light up one after another as it scrolls through the viewport.
export default function ScrollText({ text, as: Tag = "p", className = "" }: { text: string; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const words = text.split(/(\s+)/);
  const count = words.filter((w) => w.trim()).length;

  useScrollProgress(
    ref,
    (p) => {
      // Light the words between 15% and 60% of the element's trip through the viewport.
      const lit = Math.min(1, Math.max(0, (p - 0.15) / 0.45)) * count;
      ref.current?.querySelectorAll<HTMLElement>(".scroll-word").forEach((w, i) => {
        w.style.setProperty("--p", String(Math.min(1, Math.max(0, lit - i))));
      });
    },
    "view",
  );

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((w, k) =>
        w.trim() ? (
          <span key={k} className="scroll-word" aria-hidden>
            {w}
          </span>
        ) : (
          w
        ),
      )}
    </Tag>
  );
}

"use client";

import { useEffect, useRef } from "react";

// Dot + trailing ring. The ring grows over links and shows a label over [data-cursor="view"] elements.
// Fine pointers only (hidden by CSS on touch devices).
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const pos = { x: -100, y: -100 };
    const trail = { x: -100, y: -100 };
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      const target = e.target instanceof Element ? e.target : null;
      const view = target?.closest<HTMLElement>("[data-cursor]");
      const link = target?.closest("a, button, [role=button], input, select, textarea, label");
      const r = ring.current;
      if (!r) return;
      r.removeAttribute("data-hidden");
      dot.current?.removeAttribute("data-hidden");
      if (view) {
        r.dataset.state = "view";
        if (label.current) label.current.textContent = view.dataset.cursor || "View";
      } else {
        r.dataset.state = link ? "link" : "";
        if (label.current) label.current.textContent = "";
      }
    };
    const onLeave = () => {
      ring.current?.setAttribute("data-hidden", "");
      dot.current?.setAttribute("data-hidden", "");
    };
    const tick = () => {
      trail.x += (pos.x - trail.x) * 0.18;
      trail.y += (pos.y - trail.y) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${trail.x}px, ${trail.y}px, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring" data-hidden aria-hidden>
        <span ref={label} />
      </div>
      <div ref={dot} className="cursor-dot" data-hidden aria-hidden />
    </>
  );
}

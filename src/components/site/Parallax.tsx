"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Moves its child vertically as the wrapper scrolls through the viewport. The child is scaled up
// just enough to cover the travel (speed is a % of its height), so keep speed small for photos.
export default function Parallax({ children, speed = 6, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrap.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      inner.current,
      { yPercent: -speed },
      { yPercent: speed, ease: "none", scrollTrigger: { trigger: wrap.current, start: "top bottom", end: "bottom top", scrub: true } },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [speed]);

  return (
    <div ref={wrap} className={`overflow-hidden ${className}`}>
      <div ref={inner} className="relative h-full w-full will-change-transform" style={{ scale: 1 + (speed * 2.2) / 100 }}>
        {children}
      </div>
    </div>
  );
}

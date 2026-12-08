"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { ScrollState } from "@/components/three/ScrollModel";
import type { Highlight } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

const Stage = dynamic(() => import("@/components/three/Stage"), { ssr: false });
const ScrollModel = dynamic(() => import("@/components/three/ScrollModel"), { ssr: false });

// Scroll story: the model stays pinned while each highlight scrolls past; the model turns,
// and the camera moves to a new pose for every step.
export default function ProductStory({
  name,
  highlights,
  modelUrl,
  modelScale,
  fallbackImage,
  accent,
  enable3d,
}: {
  name: string;
  highlights: Highlight[];
  modelUrl: string | null;
  modelScale: number;
  fallbackImage: string | null;
  accent: string;
  enable3d: boolean;
}) {
  const section = useRef<HTMLElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const state = useRef<ScrollState>({ progress: 0, index: 0, pointerX: 0, pointerY: 0 });
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const show3d = enable3d && !!modelUrl;

  useEffect(() => {
    if (!section.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: section.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          state.current.progress = self.progress;
          setProgress(self.progress);
        },
      });
      steps.current.forEach((el, i) => {
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 60%",
          end: "bottom 60%",
          onToggle: (self) => {
            if (self.isActive) {
              state.current.index = i;
              setActive(i);
            }
          },
        });
        gsap.fromTo(
          el.querySelectorAll("[data-step-anim]"),
          { y: 60, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.08, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 75%" } },
        );
      });
    }, section);
    return () => ctx.revert();
  }, [highlights.length]);

  const onPointerMove = (e: React.PointerEvent) => {
    state.current.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    state.current.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  };

  if (!highlights.length) return null;

  return (
    <section ref={section} className="relative" onPointerMove={onPointerMove} aria-label={`${name} highlights`}>
      <div className="lg:grid lg:grid-cols-12">
        {/* Sticky visual */}
        <div className="sticky top-0 z-0 h-[52svh] p-3 pt-[calc(var(--header-h)+0.5rem)] md:px-5 lg:order-2 lg:col-span-7 lg:h-svh lg:pb-5">
          <div className="studio relative h-full overflow-hidden rounded-[calc(var(--radius)*1.3)] border border-line">
          <div
            className="absolute inset-0"
            style={{ background: "radial-gradient(50% 50% at 50% 60%, color-mix(in oklab, var(--primary) 14%, transparent), transparent 70%)" }}
          />
          {show3d ? (
            <Stage accent={accent} className="!absolute inset-0">
              <ScrollModel url={modelUrl!} scale={modelScale} state={state} />
            </Stage>
          ) : (
            highlights.map((h, i) => {
              const src = h.image || fallbackImage;
              return (
                src && (
                  <Image
                    key={i}
                    src={src}
                    alt={h.title}
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className={clsx("object-contain transition-all duration-1000 ease-out-expo", i === active ? "scale-100 opacity-100" : "scale-105 opacity-0")}
                  />
                )
              );
            })
          )}
          {/* Progress rail */}
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 lg:bottom-10">
            {highlights.map((_, i) => (
              <span key={i} className={clsx("h-1.5 rounded-full transition-all duration-500", i === active ? "w-8 bg-primary" : "w-1.5 bg-fg/25")} />
            ))}
          </div>
          <div className="absolute right-5 top-1/2 hidden h-40 w-1 -translate-y-1/2 overflow-hidden rounded-full bg-fg/10 lg:block">
            <span className="absolute left-0 top-0 w-1 rounded-full bg-primary" style={{ height: `${progress * 100}%` }} />
          </div>
          </div>
        </div>

        {/* Steps */}
        <div className="relative z-10 lg:order-1 lg:col-span-5">
          {highlights.map((h, i) => (
            <div
              key={i}
              ref={(el) => {
                steps.current[i] = el;
              }}
              className="container-x flex min-h-[80svh] items-center py-16 lg:min-h-[100svh] lg:pr-0"
            >
              <div className="glass rounded-[var(--radius)] p-7 shadow-lift lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
                <span data-step-anim className="text-gradient block font-display text-7xl font-semibold opacity-40 md:text-8xl">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 data-step-anim className="font-display text-h2 mt-2">
                  {h.title}
                </h3>
                <p data-step-anim className="mt-5 max-w-md text-lg leading-relaxed text-fg/65">
                  {h.body}
                </p>
                {h.image && show3d && (
                  <div data-step-anim className="card relative mt-8 aspect-[4/3] max-w-md overflow-hidden">
                    <Image src={h.image} alt={h.title} fill sizes="(min-width: 1024px) 28vw, 90vw" className="studio object-contain" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

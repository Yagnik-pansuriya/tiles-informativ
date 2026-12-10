import SplitHeading from "./SplitHeading";

// Inner-page header: glow backdrop, chip eyebrow, word-reveal title and a faint oversized echo of the title.
export default function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <header className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="aura -left-24 top-10 h-[28rem] w-[28rem]" style={{ background: "color-mix(in oklab, var(--primary) 26%, transparent)" }} />
        <div className="aura right-0 top-40 h-80 w-80" style={{ background: "color-mix(in oklab, var(--accent) 22%, transparent)", animationDelay: "-7s" }} />
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
            backgroundSize: "96px 96px",
            maskImage: "linear-gradient(to bottom, black, transparent 85%)",
            WebkitMaskImage: "linear-gradient(to bottom, black, transparent 85%)",
          }}
        />
      </div>
      <div className="container-x relative pb-14 pt-[calc(var(--header-h)+4.5rem)] md:pb-20 md:pt-[calc(var(--header-h)+7.5rem)]">
        {eyebrow && (
          <p className="chip" data-reveal>
            {eyebrow}
          </p>
        )}
        <SplitHeading as="h1" text={title} className="font-display text-mega mt-6 max-w-6xl" />
        {intro && (
          <p className="mt-8 max-w-2xl text-lg leading-relaxed text-fg/70" data-reveal="blur" style={{ "--d": "200ms" } as React.CSSProperties}>
            {intro}
          </p>
        )}
        {children}
      </div>
    </header>
  );
}

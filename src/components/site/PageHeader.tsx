import SplitHeading from "./SplitHeading";

export default function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <header className="container-x pb-14 pt-[calc(var(--header-h)+4rem)] md:pb-20 md:pt-[calc(var(--header-h)+7rem)]">
      {eyebrow && (
        <p className="text-eyebrow text-primary" data-reveal>
          {eyebrow}
        </p>
      )}
      <SplitHeading as="h1" text={title} className="font-display text-h1 mt-4 max-w-4xl" />
      {intro && (
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-fg/70" data-reveal style={{ "--d": "150ms" } as React.CSSProperties}>
          {intro}
        </p>
      )}
      {children}
    </header>
  );
}

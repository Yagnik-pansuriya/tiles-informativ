import SplitHeading from "./SplitHeading";

export default function PageHeader({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children?: React.ReactNode }) {
  return (
    <header className="relative overflow-hidden">
      <div className="blob -top-32 right-[-10%] h-[26rem] w-[26rem] bg-primary/15" />
      <div className="blob -left-24 top-40 h-72 w-72 bg-accent/20" style={{ animationDelay: "-7s" }} />
      <div className="container-x relative pb-12 pt-[calc(var(--header-h)+3.5rem)] md:pb-16 md:pt-[calc(var(--header-h)+6rem)]">
        {eyebrow && (
          <p className="tag" data-reveal>
            {eyebrow}
          </p>
        )}
        <SplitHeading as="h1" text={title} className="font-display text-h1 mt-6 max-w-4xl" />
        {intro && (
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-fg/65" data-reveal style={{ "--d": "150ms" } as React.CSSProperties}>
            {intro}
          </p>
        )}
        {children}
      </div>
    </header>
  );
}

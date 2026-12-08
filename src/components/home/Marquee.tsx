function Row({ items, className, reverse }: { items: string[]; className: string; reverse?: boolean }) {
  const row = [...items, ...items];
  return (
    <div className={className}>
      <div className={`${reverse ? "animate-marquee-reverse" : "animate-marquee"} flex w-max gap-10 whitespace-nowrap py-4 md:py-5`}>
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-2xl md:text-4xl" aria-hidden={i >= items.length}>
            {item}
            <svg viewBox="0 0 24 24" className="h-5 w-5 opacity-70 md:h-6 md:w-6" fill="currentColor" aria-hidden>
              <path d="M12 0c.7 6.6 5.4 11.3 12 12-6.6.7-11.3 5.4-12 12-.7-6.6-5.4-11.3-12-12C6.6 11.3 11.3 6.6 12 0Z" />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}

// Two crossing "tapes" scrolling in opposite directions.
export default function Marquee({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="relative overflow-hidden py-16 md:py-24" aria-label="Highlights">
      <Row items={[...items].reverse()} reverse className="-mx-4 rotate-2 border-y border-line bg-surface text-fg/50" />
      <Row items={items} className="-mx-4 -mt-9 -rotate-2 bg-primary text-on-primary shadow-lift md:-mt-12" />
    </section>
  );
}

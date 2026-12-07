export default function Marquee({ items }: { items: string[] }) {
  if (!items.length) return null;
  const row = [...items, ...items];
  return (
    <section className="relative overflow-hidden border-y border-line py-7" aria-label="Highlights">
      <div className="animate-marquee flex w-max gap-12 whitespace-nowrap">
        {row.map((item, i) => (
          <span key={i} className="flex items-center gap-12 font-display text-3xl text-fg/80 md:text-5xl" aria-hidden={i >= items.length}>
            {item}
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-primary" aria-hidden />
          </span>
        ))}
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import SplitHeading from "@/components/site/SplitHeading";
import TiltCard from "@/components/site/TiltCard";
import type { PublicCategory } from "@/lib/types";

// Tile wall: collections are laid out like wall tiles with grout lines, and flip down into place
// one after another as they scroll in. Sizes repeat every 6 items.
const SPANS = [
  "md:col-span-7 md:row-span-2",
  "md:col-span-5",
  "md:col-span-5",
  "md:col-span-4",
  "md:col-span-4",
  "md:col-span-4",
];

export default function CategoriesGrid({ categories, title, subtitle }: { categories: PublicCategory[]; title: string; subtitle: string }) {
  if (!categories.length) return null;
  return (
    <section className="relative py-28 md:py-40">
      {/* Grout grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: "linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)",
          backgroundSize: "120px 120px",
          maskImage: "linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)",
        }}
      />
      <div className="container-x relative">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="chip" data-reveal>
              {String(categories.length).padStart(2, "0")} collections
            </p>
            <SplitHeading text={title} className="font-display text-h1 mt-5 max-w-2xl" />
          </div>
          <p className="max-w-sm text-muted" data-reveal="blur">
            {subtitle}
          </p>
        </div>
        <div className="mt-14 grid auto-rows-[minmax(240px,32vh)] grid-cols-1 gap-3 md:grid-cols-12 md:gap-4">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              href={`/collections/${c.slug}`}
              className={clsx("group block", SPANS[i % SPANS.length])}
              data-reveal="tile"
              data-cursor="Open"
              style={{ "--d": `${(i % 3) * 110}ms` } as React.CSSProperties}
            >
              <TiltCard className="h-full overflow-hidden rounded-[var(--radius)] bg-surface ring-1 ring-line">
                {c.image && (
                  <Image
                    src={c.image}
                    alt={c.name}
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover transition-transform duration-[1.6s] ease-out-expo group-hover:scale-110"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent transition-opacity duration-700 group-hover:opacity-80" />
                <span className="absolute left-6 top-5 font-display text-5xl text-white/25 md:left-8 md:top-7 md:text-6xl">{String(i + 1).padStart(2, "0")}</span>
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 md:p-8">
                  <div>
                    <p className="text-eyebrow text-white/70">{String(c.productCount).padStart(2, "0")} designs</p>
                    <h3 className="mt-2 font-display text-3xl text-white md:text-4xl">{c.name}</h3>
                    <p className="mt-2 line-clamp-2 max-h-0 max-w-sm overflow-hidden text-sm text-white/75 opacity-0 transition-all duration-700 ease-out-expo group-hover:max-h-12 group-hover:opacity-100">
                      {c.description}
                    </p>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 -rotate-45 items-center justify-center rounded-full border border-white/40 text-white transition-all duration-500 group-hover:rotate-0 group-hover:border-transparent group-hover:bg-primary group-hover:text-bg">
                    →
                  </span>
                </div>
              </TiltCard>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

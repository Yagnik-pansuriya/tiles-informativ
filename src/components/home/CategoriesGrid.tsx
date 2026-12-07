import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import SplitHeading from "@/components/site/SplitHeading";
import TiltCard from "@/components/site/TiltCard";
import type { PublicCategory } from "@/lib/types";

// Bento layout: sizes repeat every 6 items.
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
    <section className="container-x py-28 md:py-40">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <SplitHeading text={title} className="font-display text-h1 max-w-2xl" />
        <p className="max-w-sm text-muted" data-reveal>
          {subtitle}
        </p>
      </div>
      <div className="mt-14 grid auto-rows-[minmax(240px,32vh)] grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
        {categories.map((c, i) => (
          <Link
            key={c.id}
            href={`/collections/${c.slug}`}
            className={clsx("group block", SPANS[i % SPANS.length])}
            data-reveal="scale"
            style={{ "--d": `${(i % 3) * 80}ms` } as React.CSSProperties}
          >
            <TiltCard className="h-full overflow-hidden rounded-[var(--radius)] bg-surface">
              {c.image && (
                <Image
                  src={c.image}
                  alt={c.name}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover transition-transform duration-[1.6s] ease-out-expo group-hover:scale-110"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 md:p-8">
                <div>
                  <p className="text-eyebrow text-white/70">{String(c.productCount).padStart(2, "0")} designs</p>
                  <h3 className="mt-2 font-display text-3xl text-white md:text-4xl">{c.name}</h3>
                </div>
                <span className="flex h-12 w-12 -rotate-45 items-center justify-center rounded-full border border-white/40 text-white transition-all duration-500 group-hover:rotate-0 group-hover:border-transparent group-hover:bg-primary group-hover:text-bg">
                  →
                </span>
              </div>
            </TiltCard>
          </Link>
        ))}
      </div>
    </section>
  );
}

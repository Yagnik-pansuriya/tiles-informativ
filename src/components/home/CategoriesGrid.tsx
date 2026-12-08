import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import { ArrowUpRight } from "lucide-react";
import SplitHeading from "@/components/site/SplitHeading";
import TiltCard from "@/components/site/TiltCard";
import type { PublicCategory } from "@/lib/types";

// Staggered 3-column grid; images keep their 4:5 shape so nothing is cropped.
export default function CategoriesGrid({ categories, title, subtitle }: { categories: PublicCategory[]; title: string; subtitle: string }) {
  if (!categories.length) return null;
  return (
    <section className="container-x py-24 md:py-36">
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <p className="tag" data-reveal>
            {String(categories.length).padStart(2, "0")} collections
          </p>
          <SplitHeading text={title} className="font-display text-h1 mt-5 max-w-2xl" />
        </div>
        <div className="max-w-sm" data-reveal>
          <p className="text-muted">{subtitle}</p>
          <Link href="/collections" className="btn-ghost mt-5">
            All collections
            <span className="btn-icon">
              <ArrowUpRight size={16} />
            </span>
          </Link>
        </div>
      </div>
      <div className="mt-14 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 lg:gap-6 lg:pb-20">
        {categories.map((c, i) => (
          <Link
            key={c.id}
            href={`/collections/${c.slug}`}
            className={clsx("group block", i % 3 === 1 && "lg:translate-y-20")}
            data-reveal="scale"
            style={{ "--d": `${(i % 3) * 110}ms` } as React.CSSProperties}
          >
            <TiltCard className="card overflow-hidden p-1.5 sm:p-2">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[calc(var(--radius)-6px)] bg-soft">
                {c.image && (
                  <Image
                    src={c.image}
                    alt={c.name}
                    fill
                    sizes="(min-width: 1024px) 33vw, 50vw"
                    className="object-cover transition-transform duration-[1.6s] ease-out-expo group-hover:scale-[1.06]"
                  />
                )}
                <span className="glass absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[0.65rem] font-semibold tabular-nums text-fg/80 sm:left-3 sm:top-3">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-2 pt-3 sm:px-3 sm:pt-4">
                <div className="min-w-0">
                  <h3 className="font-display truncate text-base sm:text-xl md:text-2xl">{c.name}</h3>
                  <p className="mt-0.5 text-xs text-muted sm:text-sm">
                    {c.productCount} design{c.productCount === 1 ? "" : "s"}
                  </p>
                </div>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line transition-all duration-500 ease-out-expo group-hover:rotate-45 group-hover:border-transparent group-hover:bg-primary group-hover:text-on-primary sm:h-11 sm:w-11">
                  <ArrowUpRight size={17} />
                </span>
              </div>
            </TiltCard>
          </Link>
        ))}
      </div>
    </section>
  );
}

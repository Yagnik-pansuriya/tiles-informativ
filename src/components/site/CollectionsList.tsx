import Link from "next/link";
import FitImage from "@/components/site/FitImage";
import type { PublicCategory } from "@/lib/types";

// Card grid: every collection shows its image up front, uncropped, on all screen sizes.
export default function CollectionsList({ categories }: { categories: PublicCategory[] }) {
  return (
    <ul className="container-x grid gap-6 pb-24 pt-10 md:grid-cols-2 md:pt-16 md:gap-8">
      {categories.map((c, i) => (
        <li key={c.id} data-reveal style={{ "--d": `${(i % 2) * 110}ms` } as React.CSSProperties}>
          <Link
            href={`/collections/${c.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-[calc(var(--radius)*1.25)] border border-line bg-surface/40 transition-colors duration-500 hover:border-primary/60"
          >
            <div className="relative aspect-4/3 overflow-hidden bg-surface">
              {c.image ? (
                <FitImage
                  src={c.image}
                  alt={c.name}
                  sizes="(min-width: 768px) 50vw, 100vw"
                  imgClassName="p-6 transition-transform duration-[1.2s] ease-out-expo group-hover:scale-[1.05]"
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center font-display text-7xl text-outline">{c.name.charAt(0)}</span>
              )}
              <span className="glass absolute left-4 top-4 rounded-full px-3 py-1 text-xs tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span className="glass absolute right-4 top-4 rounded-full px-3 py-1 text-xs">
                {c.productCount} {c.productCount === 1 ? "product" : "products"}
              </span>
            </div>
            <div className="flex flex-1 items-end justify-between gap-6 p-6 md:p-8">
              <div>
                <h2 className="font-display text-3xl leading-tight transition-colors duration-300 group-hover:text-primary md:text-4xl">{c.name}</h2>
                {c.description && <p className="mt-3 text-sm leading-relaxed text-muted">{c.description}</p>}
              </div>
              <span
                aria-hidden
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line transition-all duration-500 group-hover:rotate-[-45deg] group-hover:border-primary group-hover:bg-primary group-hover:text-bg"
              >
                →
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

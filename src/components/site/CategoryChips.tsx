import Link from "next/link";
import clsx from "clsx";
import type { PublicCategory } from "@/lib/types";

export default function CategoryChips({ categories, active }: { categories: PublicCategory[]; active?: string }) {
  const chip = (on: boolean) =>
    clsx(
      "shrink-0 rounded-full border px-5 py-2.5 text-sm transition",
      on ? "border-primary bg-primary text-bg" : "border-line text-fg/70 hover:border-fg/40 hover:text-fg",
    );
  return (
    <nav className="no-scrollbar mt-10 flex gap-2 overflow-x-auto" aria-label="Filter by collection" data-reveal>
      <Link href="/products" className={chip(!active)}>
        All
      </Link>
      {categories.map((c) => (
        <Link key={c.id} href={`/collections/${c.slug}`} className={chip(active === c.slug)}>
          {c.name} <span className="opacity-60">({c.productCount})</span>
        </Link>
      ))}
    </nav>
  );
}

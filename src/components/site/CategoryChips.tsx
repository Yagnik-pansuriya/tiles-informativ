import Link from "next/link";
import clsx from "clsx";
import type { PublicCategory } from "@/lib/types";

export default function CategoryChips({ categories, active }: { categories: PublicCategory[]; active?: string }) {
  const chip = (on: boolean) =>
    clsx(
      "shrink-0 rounded-full px-5 py-2.5 text-sm transition-all duration-300",
      on ? "bg-fg text-bg shadow-lg" : "text-fg/70 hover:bg-fg/[0.07] hover:text-fg",
    );
  return (
    <nav
      className="no-scrollbar mt-10 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface/50 p-1.5 backdrop-blur-md"
      aria-label="Filter by collection"
      data-reveal
    >
      <Link href="/products" className={chip(!active)}>
        All
      </Link>
      {categories.map((c) => (
        <Link key={c.id} href={`/collections/${c.slug}`} className={chip(active === c.slug)}>
          {c.name} <span className="ml-0.5 text-[0.7rem] opacity-60">{c.productCount}</span>
        </Link>
      ))}
    </nav>
  );
}

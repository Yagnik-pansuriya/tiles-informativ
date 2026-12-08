import Link from "next/link";
import clsx from "clsx";
import type { PublicCategory } from "@/lib/types";

export default function CategoryChips({ categories, active }: { categories: PublicCategory[]; active?: string }) {
  const chip = (on: boolean) =>
    clsx(
      "flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-300",
      on ? "bg-fg text-bg shadow-[var(--shadow-lg)]" : "text-fg/70 hover:bg-fg/[0.06] hover:text-fg",
    );
  const count = (n: number, on: boolean) => (
    <span className={clsx("rounded-full px-1.5 py-0.5 text-[0.65rem] tabular-nums", on ? "bg-bg/20" : "bg-fg/[0.07]")}>{n}</span>
  );
  const total = categories.reduce((n, c) => n + c.productCount, 0);
  return (
    <nav className="card no-scrollbar mt-10 inline-flex max-w-full gap-1 overflow-x-auto rounded-full! p-1.5" aria-label="Filter by collection" data-reveal>
      <Link href="/products" className={chip(!active)}>
        All {count(total, !active)}
      </Link>
      {categories.map((c) => (
        <Link key={c.id} href={`/collections/${c.slug}`} className={chip(active === c.slug)}>
          {c.name} {count(c.productCount, active === c.slug)}
        </Link>
      ))}
    </nav>
  );
}

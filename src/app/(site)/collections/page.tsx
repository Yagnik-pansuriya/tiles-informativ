import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import { getCategories, getPageSeo, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([getSettings(), getPageSeo("/collections")]);
  return buildMetadata(settings, {
    title: seo?.title || "Collections",
    description: seo?.description,
    keywords: seo?.keywords,
    image: seo?.ogImage,
    noIndex: seo?.noIndex,
    path: "/collections",
  });
}

export default async function CollectionsPage() {
  const [categories, seo] = await Promise.all([getCategories(), getPageSeo("/collections")]);
  return (
    <>
      <PageHeader eyebrow={`${categories.length} collections`} title={seo?.title || "Every surface, one *family*"} intro={seo?.description || undefined} />
      <ul className="container-x space-y-4 md:space-y-6">
        {categories.map((c, i) => (
          <li key={c.id} data-reveal style={{ "--d": `${(i % 2) * 80}ms` } as React.CSSProperties}>
            <Link
              href={`/collections/${c.slug}`}
              className="card group grid items-center gap-5 p-2 transition-all duration-700 ease-out-expo hover:-translate-y-1 hover:shadow-lift sm:grid-cols-[minmax(0,14rem)_1fr] md:grid-cols-[minmax(0,18rem)_1fr_auto] md:gap-10"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-[calc(var(--radius)-6px)] bg-soft max-sm:aspect-[4/3]">
                {c.image && (
                  <Image
                    src={c.image}
                    alt={c.name}
                    fill
                    sizes="(min-width: 768px) 18rem, (min-width: 640px) 14rem, 100vw"
                    className="object-cover transition-transform duration-1000 ease-out-expo group-hover:scale-[1.05] max-sm:object-contain"
                  />
                )}
              </div>
              <div className="px-3 pb-4 sm:py-4 md:px-0">
                <p className="font-display text-sm tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</p>
                <h2 className="font-display mt-2 text-3xl transition-colors duration-500 group-hover:text-primary md:text-5xl">{c.name}</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">{c.description}</p>
                <p className="mt-5 inline-flex rounded-full bg-soft px-3 py-1 text-xs font-medium text-fg/70">
                  {c.productCount} design{c.productCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="mr-8 hidden h-16 w-16 place-items-center rounded-full border border-line transition-all duration-500 ease-out-expo group-hover:rotate-45 group-hover:border-transparent group-hover:bg-primary group-hover:text-on-primary md:grid">
                <ArrowUpRight size={22} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

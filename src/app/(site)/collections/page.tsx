import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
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
      <PageHeader eyebrow="Collections" title={seo?.title || "Every surface, one family"} intro={seo?.description || undefined} />
      <ul className="container-x">
        {categories.map((c, i) => (
          <li key={c.id} className="border-t border-line last:border-b">
            <Link href={`/collections/${c.slug}`} className="group grid items-center gap-6 py-8 md:grid-cols-12 md:py-10" data-reveal>
              <span className="font-display text-xl text-muted md:col-span-1">{String(i + 1).padStart(2, "0")}</span>
              <h2 className="font-display text-4xl transition-transform duration-700 ease-out-expo group-hover:translate-x-4 md:col-span-5 md:text-6xl">
                {c.name}
              </h2>
              <p className="text-sm leading-relaxed text-muted md:col-span-4">{c.description}</p>
              <div className="relative hidden aspect-[4/3] overflow-hidden rounded-[var(--radius)] md:col-span-2 md:block">
                {c.image && (
                  <Image src={c.image} alt={c.name} fill sizes="16vw" className="object-cover transition-transform duration-1000 ease-out-expo group-hover:scale-110" />
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

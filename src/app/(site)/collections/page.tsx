import type { Metadata } from "next";
import CollectionsList from "@/components/site/CollectionsList";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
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
    <PageTransition>
      <PageHeader eyebrow={`${categories.length} collections`} title={seo?.title || "Every surface, one family"} intro={seo?.description || undefined} />
      <CollectionsList categories={categories} />
    </PageTransition>
  );
}

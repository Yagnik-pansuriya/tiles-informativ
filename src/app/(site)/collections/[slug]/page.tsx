import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumbs from "@/components/site/Breadcrumbs";
import CategoryChips from "@/components/site/CategoryChips";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
import ProductGrid from "@/components/site/ProductGrid";
import { getCategories, getCategoryBySlug, getProducts, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.length ? categories.map((c) => ({ slug: c.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [settings, category] = await Promise.all([getSettings(), getCategoryBySlug(slug)]);
  if (!category) return { title: "Collection not found" };
  return buildMetadata(settings, {
    title: category.seoTitle || category.name,
    description: category.seoDescription || category.description,
    keywords: category.seoKeywords,
    image: category.image,
    path: `/collections/${category.slug}`,
  });
}

export default async function CollectionPage({ params }: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  const [products, categories] = await Promise.all([getProducts(slug), getCategories()]);

  return (
    <PageTransition>
      <PageHeader eyebrow={`${products.length} designs`} title={category.name} intro={category.description}>
        <div className="mt-8">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Collections", href: "/collections" },
              { label: category.name, href: `/collections/${category.slug}` },
            ]}
          />
        </div>
        <CategoryChips categories={categories} active={category.slug} />
      </PageHeader>
      <ProductGrid products={products} listName={category.name} />
    </PageTransition>
  );
}

import type { Metadata } from "next";
import CategoryChips from "@/components/site/CategoryChips";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
import ProductGrid from "@/components/site/ProductGrid";
import { getCategories, getPageSeo, getProducts, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, seo] = await Promise.all([getSettings(), getPageSeo("/products")]);
  return buildMetadata(settings, {
    title: seo?.title || "All Products",
    description: seo?.description,
    keywords: seo?.keywords,
    image: seo?.ogImage,
    noIndex: seo?.noIndex,
    path: "/products",
  });
}

export default async function ProductsPage() {
  const [products, categories, seo] = await Promise.all([getProducts(), getCategories(), getPageSeo("/products")]);
  return (
    <PageTransition>
      <PageHeader eyebrow={`${products.length} designs`} title={seo?.title || "The complete range"} intro={seo?.description || undefined}>
        <CategoryChips categories={categories} />
      </PageHeader>
      <ProductGrid products={products} listName="All products" />
    </PageTransition>
  );
}

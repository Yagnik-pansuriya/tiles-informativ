import Link from "next/link";
import ProductForm from "@/components/admin/ProductForm";
import { PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/site-url";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function NewProduct() {
  const categories = await db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } });
  const order = ((await db.product.aggregate({ _max: { order: true } }))._max.order ?? -1) + 1;
  return (
    <>
      <PageTitle title="New product" actions={<Link href="/admin/products" className="a-btn">← All products</Link>} />
      <ProductForm
        siteUrl={SITE_URL}
        categories={categories}
        product={{
          name: "",
          slug: "",
          code: null,
          tagline: "",
          shortDescription: "",
          description: "",
          categoryId: categories[0]?.id ?? null,
          coverImage: null,
          gallery: [],
          modelUrl: null,
          modelScale: 1,
          features: [],
          specs: [],
          finishes: [],
          highlights: [],
          isFeatured: false,
          isPublished: true,
          order,
          seoTitle: null,
          seoDescription: null,
          seoKeywords: null,
          ogImage: null,
          canonicalUrl: null,
          noIndex: false,
        }}
      />
    </>
  );
}

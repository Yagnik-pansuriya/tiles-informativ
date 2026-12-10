import Link from "next/link";
import { notFound } from "next/navigation";
import ProductForm from "@/components/admin/ProductForm";
import { PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { asArray, asStringArray, pickFeature, pickFinish, pickHighlight, pickSpec } from "@/lib/json";
import { SITE_URL } from "@/lib/site-url";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function EditProduct({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [product, categories] = await Promise.all([
    db.product.findUnique({ where: { id } }),
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!product) notFound();

  return (
    <>
      <PageTitle
        title={product.name}
        description={`Last updated ${product.updatedAt.toLocaleString()}`}
        actions={<Link href="/admin/products" className="a-btn">← All products</Link>}
      />
      {sp.created && <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800">Product created.</p>}
      <ProductForm
        siteUrl={SITE_URL}
        categories={categories}
        product={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          code: product.code,
          tagline: product.tagline,
          shortDescription: product.shortDescription,
          description: product.description,
          categoryId: product.categoryId,
          coverImage: product.coverImage,
          gallery: asStringArray(product.gallery),
          modelUrl: product.modelUrl,
          modelScale: product.modelScale,
          features: asArray(product.features, pickFeature),
          specs: asArray(product.specs, pickSpec),
          finishes: asArray(product.finishes, pickFinish),
          highlights: asArray(product.highlights, pickHighlight),
          isFeatured: product.isFeatured,
          isPublished: product.isPublished,
          order: product.order,
          seoTitle: product.seoTitle,
          seoDescription: product.seoDescription,
          seoKeywords: product.seoKeywords,
          ogImage: product.ogImage,
          canonicalUrl: product.canonicalUrl,
          noIndex: product.noIndex,
        }}
      />
    </>
  );
}

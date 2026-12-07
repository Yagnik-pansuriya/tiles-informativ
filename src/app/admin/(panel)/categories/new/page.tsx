import Link from "next/link";
import CategoryForm from "@/components/admin/CategoryForm";
import { PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/site-url";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function NewCategory() {
  const order = ((await db.category.aggregate({ _max: { order: true } }))._max.order ?? -1) + 1;
  return (
    <>
      <PageTitle title="New collection" actions={<Link href="/admin/categories" className="a-btn">← All collections</Link>} />
      <CategoryForm
        siteUrl={SITE_URL}
        category={{ name: "", slug: "", description: "", image: null, order, isActive: true, seoTitle: null, seoDescription: null, seoKeywords: null }}
      />
    </>
  );
}

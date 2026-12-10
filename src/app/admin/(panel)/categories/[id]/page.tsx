import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryForm from "@/components/admin/CategoryForm";
import { PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/site-url";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function EditCategory({ params, searchParams }: PageProps<"/admin/categories/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const category = await db.category.findUnique({ where: { id } });
  if (!category) notFound();
  const { createdAt: _c, updatedAt: _u, ...value } = category;
  return (
    <>
      <PageTitle title={category.name} actions={<Link href="/admin/categories" className="a-btn">← All collections</Link>} />
      {sp.created && <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800">Collection created.</p>}
      <CategoryForm siteUrl={SITE_URL} category={value} />
    </>
  );
}

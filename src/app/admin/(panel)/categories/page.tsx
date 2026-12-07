import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { Badge, EmptyState, PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { deleteCategoryAction } from "../../_actions/categories";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function CategoriesAdmin({ searchParams }: PageProps<"/admin/categories">) {
  const sp = await searchParams;
  const categories = await db.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <>
      <PageTitle
        title="Collections"
        description="Group products into collections (categories). Each has its own page and SEO."
        actions={
          <Link href="/admin/categories/new" className="a-btn a-btn-primary">
            + New collection
          </Link>
        }
      />
      {sp.deleted && <p className="mb-4 rounded-lg bg-fg/5 px-4 py-2.5 text-sm">Collection deleted. Its products are now uncategorised.</p>}
      {categories.length === 0 ? (
        <EmptyState title="No collections yet" action={<Link href="/admin/categories/new" className="a-btn a-btn-primary">+ New collection</Link>} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id} className="a-card overflow-hidden">
              <Link href={`/admin/categories/${c.id}`} className="block aspect-[16/9] bg-fg/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" />}
              </Link>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/admin/categories/${c.id}`} className="font-medium hover:text-primary">
                    {c.name}
                  </Link>
                  {c.isActive ? <Badge tone="green">Active</Badge> : <Badge>Hidden</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted">
                  /{c.slug} · {c._count.products} products · order {c.order}
                </p>
                <div className="mt-4 flex gap-2">
                  <Link href={`/admin/categories/${c.id}`} className="a-btn !py-1.5">
                    Edit
                  </Link>
                  <form action={deleteCategoryAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton className="a-btn a-btn-danger !py-1.5" confirm={`Delete “${c.name}”? Products stay but become uncategorised.`}>
                      Delete
                    </ConfirmButton>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

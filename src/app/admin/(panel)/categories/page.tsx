import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { Badge, EmptyState, PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { isNavEnabled } from "@/lib/settings-schema";
import { deleteCategoryAction, toggleCategoryActiveAction } from "../../_actions/categories";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function CategoriesAdmin({ searchParams }: PageProps<"/admin/categories">) {
  const sp = await searchParams;
  const [categories, { nav }] = await Promise.all([
    db.category.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { products: true } } } }),
    getSettings(),
  ]);
  const activeCount = categories.filter((c) => c.isActive).length;
  const inMenu = isNavEnabled(nav, "collections");
  return (
    <>
      <PageTitle
        title="Collections"
        description={`Group products into collections. ${activeCount} of ${categories.length} active — inactive collections are hidden on the website.`}
        actions={
          <Link href="/admin/categories/new" className="a-btn a-btn-primary">
            + New collection
          </Link>
        }
      />
      {!inMenu && (
        <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-2.5 text-sm">
          The Collections link is currently hidden from the site header.{" "}
          <Link href="/admin/navigation" className="font-medium text-primary underline-offset-2 hover:underline">
            Manage header menu
          </Link>
        </p>
      )}
      {sp.deleted && <p className="mb-4 rounded-lg bg-fg/5 px-4 py-2.5 text-sm">Collection deleted. Its products are now uncategorised.</p>}
      {categories.length === 0 ? (
        <EmptyState title="No collections yet" action={<Link href="/admin/categories/new" className="a-btn a-btn-primary">+ New collection</Link>} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id} className={`a-card overflow-hidden ${c.isActive ? "" : "opacity-70"}`}>
              <Link href={`/admin/categories/${c.id}`} className="block aspect-[16/9] bg-fg/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image && <img src={c.image} alt="" className="h-full w-full object-cover" />}
              </Link>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/admin/categories/${c.id}`} className="font-medium hover:text-primary">
                    {c.name}
                  </Link>
                  {c.isActive ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}
                </div>
                <p className="mt-1 text-xs text-muted">
                  /{c.slug} · {c._count.products} products · order {c.order}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/admin/categories/${c.id}`} className="a-btn !py-1.5">
                    Edit
                  </Link>
                  <form action={toggleCategoryActiveAction}>
                    <input type="hidden" name="id" value={c.id} />
                    <ConfirmButton className="a-btn !py-1.5">{c.isActive ? "Make inactive" : "Make active"}</ConfirmButton>
                  </form>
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

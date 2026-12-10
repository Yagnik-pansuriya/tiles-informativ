import Link from "next/link";
import clsx from "clsx";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { Badge, EmptyState, PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { deleteProductAction, duplicateProductAction, toggleProductAction } from "../../_actions/products";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function ProductsAdmin({ searchParams }: PageProps<"/admin/products">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const status = typeof sp.status === "string" ? sp.status : "";

  const where: Prisma.ProductWhereInput = {
    ...(q ? { OR: [{ name: { contains: q } }, { code: { contains: q } }, { slug: { contains: q } }] } : {}),
    ...(category ? { categoryId: category === "none" ? null : category } : {}),
    ...(status === "published" ? { isPublished: true } : status === "draft" ? { isPublished: false } : status === "featured" ? { isFeatured: true } : {}),
  };

  const [products, categories] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { category: { select: { name: true } } } }),
    db.category.findMany({ orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);

  return (
    <>
      <PageTitle
        title="Products"
        description={`${products.length} product${products.length === 1 ? "" : "s"}`}
        actions={
          <Link href="/admin/products/new" className="a-btn a-btn-primary">
            + New product
          </Link>
        }
      />
      {sp.deleted && <p className="mb-4 rounded-lg bg-fg/5 px-4 py-2.5 text-sm">Product deleted.</p>}

      <form className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <input name="q" defaultValue={q} placeholder="Search name, code or slug…" className="a-input col-span-2 sm:!w-64" />
        <select name="category" defaultValue={category} className="a-input sm:!w-48">
          <option value="">All collections</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="none">Uncategorised</option>
        </select>
        <select name="status" defaultValue={status} className="a-input sm:!w-40">
          <option value="">Any status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="featured">Featured</option>
        </select>
        <button className={(q || category || status) ? "a-btn" : "a-btn col-span-2"}>Filter</button>
        {(q || category || status) && (
          <Link href="/admin/products" className="a-btn">
            Reset
          </Link>
        )}
      </form>

      {products.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Try a different filter, or create your first product."
          action={
            <Link href="/admin/products/new" className="a-btn a-btn-primary">
              + New product
            </Link>
          }
        />
      ) : (
        <>
          {/* Phones: stacked cards instead of a sideways-scrolling table. */}
          <ul className="space-y-3 md:hidden">
            {products.map((p) => (
              <li key={p.id} className="a-card p-3">
                <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                  <span className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-fg/5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.coverImage && <img src={p.coverImage} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {p.code ?? p.slug} · {p.category?.name ?? "Uncategorised"}
                    </span>
                  </span>
                </Link>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <StatusToggles p={p} />
                  {p.modelUrl ? <Badge tone="green">GLB</Badge> : <Badge tone="amber">No 3D</Badge>}
                </div>
                <RowActions p={p} className="mt-3 border-t border-line pt-3" />
              </li>
            ))}
          </ul>
          <div className="a-card hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-line text-left text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Collection</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">3D</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-fg/[0.02]">
                    <td className="px-4 py-3">
                      <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-fg/5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {p.coverImage && <img src={p.coverImage} alt="" className="h-full w-full object-cover" />}
                        </span>
                        <span>
                          <span className="block font-medium hover:text-primary">{p.name}</span>
                          <span className="text-xs text-muted">{p.code ?? p.slug}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-muted">{p.category?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      <StatusToggles p={p} />
                    </td>
                    <td className="px-4 py-3">{p.modelUrl ? <Badge tone="green">GLB</Badge> : <Badge tone="amber">None</Badge>}</td>
                    <td className="px-4 py-3">
                      <RowActions p={p} className="justify-end" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

type Row = { id: string; name: string; slug: string; isPublished: boolean; isFeatured: boolean };

function StatusToggles({ p }: { p: Row }) {
  return (
    <div className="flex gap-1.5">
      <form action={toggleProductAction}>
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="field" value="isPublished" />
        <button title="Toggle published">{p.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>}</button>
      </form>
      <form action={toggleProductAction}>
        <input type="hidden" name="id" value={p.id} />
        <input type="hidden" name="field" value="isFeatured" />
        <button title="Toggle featured">{p.isFeatured ? <Badge tone="blue">Featured</Badge> : <Badge>Not featured</Badge>}</button>
      </form>
    </div>
  );
}

function RowActions({ p, className }: { p: Row; className?: string }) {
  return (
    <div className={clsx("flex flex-wrap gap-1.5", className)}>
      <Link href={`/admin/products/${p.id}`} className="a-btn !py-1.5">
        Edit
      </Link>
      {p.isPublished && (
        <a href={`/products/${p.slug}`} target="_blank" className="a-btn !py-1.5" title="View on site">
          ↗
        </a>
      )}
      <form action={duplicateProductAction}>
        <input type="hidden" name="id" value={p.id} />
        <ConfirmButton className="a-btn !py-1.5">Duplicate</ConfirmButton>
      </form>
      <form action={deleteProductAction}>
        <input type="hidden" name="id" value={p.id} />
        <ConfirmButton className="a-btn a-btn-danger !py-1.5" confirm={`Delete “${p.name}”? This cannot be undone.`}>
          Delete
        </ConfirmButton>
      </form>
    </div>
  );
}

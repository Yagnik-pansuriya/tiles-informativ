import Link from "next/link";
import { connection } from "next/server";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

const VERBS: Record<string, string> = { login: "signed in", create: "created", update: "updated", delete: "deleted", upload: "uploaded" };

function timeAgo(date: Date) {
  const s = Math.round((Date.now() - date.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return date.toLocaleDateString();
}

export default async function Dashboard({ searchParams }: PageProps<"/admin">) {
  await connection();
  const { error } = await searchParams;
  const [products, published, featured, categories, slides, media, activity, all] = await Promise.all([
    db.product.count(),
    db.product.count({ where: { isPublished: true } }),
    db.product.count({ where: { isFeatured: true, isPublished: true } }),
    db.category.count(),
    db.heroSlide.count({ where: { isActive: true } }),
    db.mediaAsset.count(),
    db.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 12, include: { user: { select: { name: true } } } }),
    db.product.findMany({
      select: { id: true, name: true, seoTitle: true, seoDescription: true, seoKeywords: true, coverImage: true, modelUrl: true, shortDescription: true, isPublished: true },
    }),
  ]);

  const issues = all
    .filter((p) => p.isPublished)
    .map((p) => ({
      ...p,
      problems: [
        !p.seoDescription && !p.shortDescription && "No meta description",
        !p.seoKeywords && "No focus keywords",
        !p.coverImage && "No cover image",
        !p.modelUrl && "No 3D model",
        p.seoTitle && p.seoTitle.length > 60 && "Meta title too long",
      ].filter(Boolean) as string[],
    }))
    .filter((p) => p.problems.length);

  const stats = [
    { label: "Products", value: products, sub: `${published} published`, href: "/admin/products" },
    { label: "Featured", value: featured, sub: "in 3D showcase", href: "/admin/products?status=featured" },
    { label: "Collections", value: categories, sub: "categories", href: "/admin/categories" },
    { label: "Hero slides", value: slides, sub: "active", href: "/admin/hero" },
    { label: "Media files", value: media, sub: "uploaded", href: "/admin/media" },
  ];

  return (
    <>
      <PageTitle
        title="Dashboard"
        description="Overview of your website content."
        actions={
          <>
            <Link href="/admin/products/new" className="a-btn a-btn-primary">
              + New product
            </Link>
            <Link href="/admin/hero/new" className="a-btn">
              + Hero slide
            </Link>
          </>
        }
      />
      {error === "forbidden" && (
        <p className="mb-6 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800">
          That page needs super-admin access.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="a-card p-4 transition last:col-span-2 hover:border-primary/40 sm:p-5 sm:last:col-span-1">
            <p className="text-xs text-muted">{s.label}</p>
            <p className="mt-2 text-2xl font-semibold sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-xs text-muted">{s.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="SEO & content health" description="Published products that could be improved.">
          {issues.length === 0 ? (
            <p className="text-sm text-emerald-700">All published products look complete.</p>
          ) : (
            <ul className="divide-y divide-line">
              {issues.slice(0, 8).map((p) => (
                <li key={p.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                  <Link href={`/admin/products/${p.id}#seo`} className="text-sm hover:text-primary">
                    {p.name}
                  </Link>
                  <div className="flex flex-wrap gap-1 sm:justify-end">
                    {p.problems.map((pr) => (
                      <Badge key={pr} tone="amber">
                        {pr}
                      </Badge>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent activity">
          {activity.length === 0 ? (
            <p className="text-sm text-muted">No activity yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {activity.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-sm sm:items-center">
                  <span className="min-w-0 sm:truncate">
                    <span className="text-muted">{a.user?.name ?? "System"}</span> {VERBS[a.action] ?? a.action}
                    {a.action !== "login" && ` ${a.entity}`}
                    {a.summary && <span className="text-fg/80"> · {a.summary}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-muted">{timeAgo(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

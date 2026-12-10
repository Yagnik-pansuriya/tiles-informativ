import Link from "next/link";
import PageSeoForm from "@/components/admin/PageSeoForm";
import SeoSettingsForm from "@/components/admin/SeoSettingsForm";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/site-url";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

const PAGES = [
  { path: "/", label: "Home" },
  { path: "/products", label: "Products" },
  { path: "/collections", label: "Collections" },
  { path: "/about", label: "About" },
  { path: "/contact", label: "Contact" },
];

type AuditRow = { name: string; seoTitle: string | null; seoDescription: string | null; seoKeywords: string | null; ogImage: string | null; noIndex: boolean; shortDescription: string };

// One [column label, badge] pair per audit column — shared by the table and the phone list.
function auditBadges(p: AuditRow): [string, React.ReactNode][] {
  const tLen = (p.seoTitle ?? p.name).length;
  const dLen = (p.seoDescription ?? p.shortDescription).length;
  return [
    ["Title", <Badge key="t" tone={tLen > 60 ? "red" : p.seoTitle ? "green" : "neutral"}>{p.seoTitle ? `${tLen} chars` : "fallback"}</Badge>],
    ["Description", <Badge key="d" tone={dLen === 0 ? "red" : dLen > 160 ? "amber" : p.seoDescription ? "green" : "neutral"}>{p.seoDescription ? `${dLen} chars` : dLen ? "fallback" : "missing"}</Badge>],
    ["Keywords", <Badge key="k" tone={p.seoKeywords ? "green" : "amber"}>{p.seoKeywords ? p.seoKeywords.split(",").length : "none"}</Badge>],
    ["Share image", <Badge key="o" tone={p.ogImage ? "green" : "neutral"}>{p.ogImage ? "custom" : "cover"}</Badge>],
    ["Index", p.noIndex ? <Badge key="i" tone="amber">noindex</Badge> : <Badge key="i" tone="green">index</Badge>],
  ];
}

export default async function SeoAdmin() {
  const [{ seo }, pageRows, products] = await Promise.all([
    getSettings(),
    db.pageSeo.findMany(),
    db.product.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true, seoTitle: true, seoDescription: true, seoKeywords: true, ogImage: true, noIndex: true, isPublished: true, shortDescription: true },
    }),
  ]);
  const byPath = new Map(pageRows.map((r) => [r.path, r]));

  return (
    <>
      <PageTitle
        title="SEO"
        description="Search appearance for the whole site, each page and every product."
        actions={
          <>
            <a href="/sitemap.xml" target="_blank" className="a-btn">
              sitemap.xml ↗
            </a>
            <a href="/robots.txt" target="_blank" className="a-btn">
              robots.txt ↗
            </a>
          </>
        }
      />
      <SeoSettingsForm initial={{ seo }} />

      <h2 className="mb-3 mt-10 text-sm font-semibold">Page SEO</h2>
      <div className="space-y-3">
        {PAGES.map((p) => (
          <PageSeoForm
            key={p.path}
            path={p.path}
            label={p.label}
            value={byPath.get(p.path) ?? null}
            fallbackTitle={p.path === "/" ? seo.defaultTitle : seo.titleTemplate.replace("%s", p.label)}
            fallbackDescription={seo.defaultDescription}
            siteUrl={SITE_URL}
          />
        ))}
      </div>

      <Card title="Product SEO audit" description="Click a product to edit its SEO." className="mt-10">
        <ul className="divide-y divide-line md:hidden">
          {products.map((p) => (
            <li key={p.id} className="py-3">
              <Link href={`/admin/products/${p.id}#seo`} className="font-medium hover:text-primary">
                {p.name}
              </Link>
              {!p.isPublished && <span className="ml-2 text-xs text-muted">(draft)</span>}
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-muted">
                {auditBadges(p).map(([label, badge]) => (
                  <span key={label} className="inline-flex items-center gap-1">
                    {label} {badge}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                <th className="py-2 font-medium">Product</th>
                <th className="py-2 font-medium">Title</th>
                <th className="py-2 font-medium">Description</th>
                <th className="py-2 font-medium">Keywords</th>
                <th className="py-2 font-medium">Share image</th>
                <th className="py-2 font-medium">Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5">
                    <Link href={`/admin/products/${p.id}#seo`} className="hover:text-primary">
                      {p.name}
                    </Link>
                    {!p.isPublished && <span className="ml-2 text-xs text-muted">(draft)</span>}
                  </td>
                  {auditBadges(p).map(([label, badge]) => (
                    <td key={label}>{badge}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

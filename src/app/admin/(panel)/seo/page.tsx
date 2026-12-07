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
        <div className="overflow-x-auto">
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
              {products.map((p) => {
                const tLen = (p.seoTitle ?? p.name).length;
                const dLen = (p.seoDescription ?? p.shortDescription).length;
                return (
                  <tr key={p.id}>
                    <td className="py-2.5">
                      <Link href={`/admin/products/${p.id}#seo`} className="hover:text-primary">
                        {p.name}
                      </Link>
                      {!p.isPublished && <span className="ml-2 text-xs text-muted">(draft)</span>}
                    </td>
                    <td>
                      <Badge tone={tLen > 60 ? "red" : p.seoTitle ? "green" : "neutral"}>{p.seoTitle ? `${tLen} chars` : "fallback"}</Badge>
                    </td>
                    <td>
                      <Badge tone={dLen === 0 ? "red" : dLen > 160 ? "amber" : p.seoDescription ? "green" : "neutral"}>{p.seoDescription ? `${dLen} chars` : dLen ? "fallback" : "missing"}</Badge>
                    </td>
                    <td>
                      <Badge tone={p.seoKeywords ? "green" : "amber"}>{p.seoKeywords ? p.seoKeywords.split(",").length : "none"}</Badge>
                    </td>
                    <td>
                      <Badge tone={p.ogImage ? "green" : "neutral"}>{p.ogImage ? "custom" : "cover"}</Badge>
                    </td>
                    <td>{p.noIndex ? <Badge tone="amber">noindex</Badge> : <Badge tone="green">index</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

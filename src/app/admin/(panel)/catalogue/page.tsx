import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import DomainSettingsForm from "@/components/admin/catalogue/DomainSettingsForm";
import { Badge, Card, EmptyState, PageTitle } from "@/components/admin/ui";
import { allowedDomains } from "@/lib/catalogue/domain";
import { normalizeDomain } from "@/lib/catalogue/links";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { SITE_URL } from "@/lib/site-url";
import { createProductCatalogueAction, deleteCatalogueAction, toggleCatalogueActiveAction } from "../../_actions/catalogue";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function CatalogueAdmin({ searchParams }: PageProps<"/admin/catalogue">) {
  const sp = await searchParams;
  const [catalogues, { catalogue: settings }, domains] = await Promise.all([
    db.catalogue.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }], include: { _count: { select: { hotspots: true } } } }),
    getSettings(),
    allowedDomains(),
  ]);

  return (
    <>
      <PageTitle
        title="Catalogue"
        description="Downloadable PDF catalogues. Each product gets a QR code and link pointing at the domain the PDF was downloaded from."
        actions={
          <>
            <form action={createProductCatalogueAction}>
              <ConfirmButton className="a-btn a-btn-primary">⚡ Catalogue from my products</ConfirmButton>
            </form>
            <Link href="/admin/catalogue/new" className="a-btn">
              + New catalogue
            </Link>
          </>
        }
      />
      {sp.deleted && <p className="mb-4 rounded-lg bg-fg/5 px-4 py-2.5 text-sm">Catalogue deleted.</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div>
          {catalogues.length === 0 ? (
            <EmptyState
              title="No catalogues yet"
              description="Generate one from your products in one click (no upload needed), or create one from your own PDF."
              action={
                <form action={createProductCatalogueAction}>
                  <ConfirmButton className="a-btn a-btn-primary">⚡ Catalogue from my products</ConfirmButton>
                </form>
              }
            />
          ) : (
            <ul className="space-y-4">
              {catalogues.map((c) => {
                const extras = c.productMode === "ACTIVE" ? "all active" : c.productMode === "ALL" ? "all" : Array.isArray(c.extraProducts) ? c.extraProducts.length : 0;
                return (
                  <li key={c.id} className={`a-card flex gap-4 p-4 ${c.isActive ? "" : "opacity-70"}`}>
                    <Link href={`/admin/catalogue/${c.id}`} className="aspect-[3/4] w-24 shrink-0 overflow-hidden rounded-lg bg-fg/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {c.coverImage && <img src={c.coverImage} alt="" className="h-full w-full object-cover" />}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/admin/catalogue/${c.id}`} className="font-medium hover:text-primary">
                          {c.title}
                        </Link>
                        {c.isActive ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}
                        <Badge tone="blue">{c.sourcePdf ? "Uploaded PDF" : "From products"}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        {c.sourcePdf ? `${c.pageCount} pages · ${c._count.hotspots} placed QR codes · ` : ""}
                        {extras} products · {c.showQr ? "QR codes" : "no QR"} · {c.showOpenButton ? "buttons" : "no buttons"} · {c.downloads} downloads
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link href={`/admin/catalogue/${c.id}`} className="a-btn !py-1.5">
                          Edit &amp; QR codes
                        </Link>
                        <a href={`/admin/catalogue-preview/${c.id}`} target="_blank" className="a-btn !py-1.5">
                          Preview PDF ↗
                        </a>
                        <form action={toggleCatalogueActiveAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <ConfirmButton className="a-btn !py-1.5">{c.isActive ? "Make inactive" : "Make active"}</ConfirmButton>
                        </form>
                        <form action={deleteCatalogueAction}>
                          <input type="hidden" name="id" value={c.id} />
                          <ConfirmButton className="a-btn a-btn-danger !py-1.5" confirm={`Delete “${c.title}” and all its QR codes?`}>
                            Delete
                          </ConfirmButton>
                        </form>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <Card title="Domains & website page" description={`Active domains: ${domains.join(", ")}`}>
          <DomainSettingsForm
            domains={settings.domains}
            pageTitle={settings.pageTitle}
            pageIntro={settings.pageIntro}
            mainDomain={normalizeDomain(new URL(SITE_URL).host)}
          />
        </Card>
      </div>
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import CatalogueForm from "@/components/admin/catalogue/CatalogueForm";
import CopyLink from "@/components/admin/catalogue/CopyLink";
import PageEditor from "@/components/admin/catalogue/PageEditor";
import SourceUpload from "@/components/admin/catalogue/SourceUpload";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { allowedDomains } from "@/lib/catalogue/domain";
import { baseUrlForDomain } from "@/lib/catalogue/links";
import { db } from "@/lib/db";
import { asStringArray } from "@/lib/json";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function EditCatalogue({ params, searchParams }: PageProps<"/admin/catalogue/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [catalogue, products, domains] = await Promise.all([
    db.catalogue.findUnique({
      where: { id },
      include: {
        hotspots: {
          orderBy: [{ page: "asc" }, { y: "asc" }],
          select: { id: true, page: true, x: true, y: true, size: true, label: true, productId: true, linkPath: true, isActive: true },
        },
      },
    }),
    db.product.findMany({
      orderBy: [{ category: { order: "asc" } }, { order: "asc" }, { name: "asc" }],
      select: { id: true, name: true, code: true, slug: true, isPublished: true, category: { select: { name: true } } },
    }),
    allowedDomains(),
  ]);
  if (!catalogue) notFound();

  const editorProducts = products.map((p) => ({ id: p.id, name: p.name, code: p.code, slug: p.slug, isPublished: p.isPublished, category: p.category?.name ?? null }));
  const outside = catalogue.hotspots.filter((h) => h.page > catalogue.pageCount).length;

  return (
    <>
      <PageTitle
        title={catalogue.title}
        description={
          catalogue.sourcePdf
            ? `Uploaded PDF · ${catalogue.pageCount} pages · ${catalogue.hotspots.length} placed QR codes · ${catalogue.downloads} downloads`
            : `Generated from your products · ${catalogue.downloads} downloads`
        }
        actions={
          <>
            <Link href="/admin/catalogue" className="a-btn">
              ← All catalogues
            </Link>
            {catalogue.isActive ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}
          </>
        }
      />
      {sp.created && (
        <p className="mb-4 rounded-lg bg-emerald-500/10 px-4 py-2.5 text-sm">
          {catalogue.productMode === "SELECTED" && !catalogue.sourcePdf
            ? "Catalogue created. Upload your PDF below, or choose products further down."
            : "Catalogue created from your products and ready to download. Adjust the options below and click Preview."}
        </p>
      )}

      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card
            title={catalogue.sourcePdf ? "Uploaded PDF" : "Your own PDF (optional)"}
            description={
              catalogue.sourcePdf
                ? "The base file. Replace it any time, e.g. for a new edition; placed QR codes are kept."
                : "Not needed: without a PDF the catalogue is generated from your products. Upload one only to use your own designed catalogue."
            }
          >
            <SourceUpload
              catalogueId={catalogue.id}
              hasSource={!!catalogue.sourcePdf}
              pageCount={catalogue.pageCount}
              sizeMb={Math.round((catalogue.sourceSize / 1024 / 1024) * 10) / 10}
              coverImage={catalogue.coverImage}
            />
          </Card>
          <Card title="Download links" description="Each domain gets its own copy, with QR codes and links for that domain. Copies are rebuilt automatically after any change.">
            <ul className="space-y-2">
              {domains.map((d) => {
                const publicUrl = `${baseUrlForDomain(d)}/catalogue/${catalogue.slug}/download`;
                return (
                  <li key={d} className="rounded-lg border border-line p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">{d}</span>
                      <div className="flex shrink-0 gap-1.5">
                        <a className="a-btn !px-2 !py-1 text-xs" href={`/admin/catalogue-preview/${catalogue.id}?domain=${encodeURIComponent(d)}`} target="_blank">
                          Preview ↗
                        </a>
                        <a className="a-btn !px-2 !py-1 text-xs" href={`/admin/catalogue-preview/${catalogue.id}?domain=${encodeURIComponent(d)}&download`}>
                          Download
                        </a>
                        <CopyLink url={publicUrl} />
                      </div>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted">{publicUrl}</p>
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>

        {catalogue.sourcePdf && (
        <Card title="QR codes on pages" description="Place a QR code next to each product. It links to the product page on whichever domain the catalogue was downloaded from.">
          {outside > 0 && (
            <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-2.5 text-sm">
              {outside} QR code(s) are on pages that no longer exist in the PDF and are skipped.
            </p>
          )}
          {catalogue.sourcePdf && (
            <PageEditor
              catalogueId={catalogue.id}
              sourceKey={catalogue.sourcePdf}
              pageCount={catalogue.pageCount}
              defaultSize={catalogue.qrSize}
              showLabels={catalogue.showLabels}
              initialHotspots={catalogue.hotspots}
              products={editorProducts}
              domains={domains}
            />
          )}
        </Card>
        )}

        <CatalogueForm
          catalogue={{
            id: catalogue.id,
            title: catalogue.title,
            slug: catalogue.slug,
            description: catalogue.description,
            fileName: catalogue.fileName,
            isActive: catalogue.isActive,
            order: catalogue.order,
            qrSize: catalogue.qrSize,
            showLabels: catalogue.showLabels,
            extraProducts: asStringArray(catalogue.extraProducts),
            extraPosition: catalogue.extraPosition,
            productMode: catalogue.productMode,
            showQr: catalogue.showQr,
            showOpenButton: catalogue.showOpenButton,
            coverImage: catalogue.coverImage,
            hasSource: !!catalogue.sourcePdf,
          }}
          products={editorProducts}
        />
      </div>
    </>
  );
}

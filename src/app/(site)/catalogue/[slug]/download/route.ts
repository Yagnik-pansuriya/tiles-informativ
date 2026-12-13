import { getCataloguePdf } from "@/lib/catalogue/build";
import { resolveCatalogueDomain } from "@/lib/catalogue/domain";
import { servePdf } from "@/lib/catalogue/serve";
import { db } from "@/lib/db";

// Public download. The PDF's QR codes and links point at the domain the visitor is on.
// ?view=1 opens it in the browser instead of downloading.
export async function GET(request: Request, ctx: RouteContext<"/catalogue/[slug]/download">) {
  const { slug } = await ctx.params;
  const catalogue = await db.catalogue.findUnique({ where: { slug }, select: { id: true, isActive: true } });
  if (!catalogue?.isActive) return new Response("Catalogue not found", { status: 404 });

  const { domain, baseUrl } = await resolveCatalogueDomain(request);
  const result = await getCataloguePdf(catalogue.id, domain, baseUrl);
  if (!result) return new Response("Catalogue not found", { status: 404 });

  const view = new URL(request.url).searchParams.has("view");
  // Count full downloads only (not the partial range requests a PDF viewer makes).
  if (!request.headers.get("range")) {
    await db.catalogue.update({ where: { id: catalogue.id }, data: { downloads: { increment: 1 } } }).catch(() => {});
  }
  return servePdf(request, result.file, {
    fileName: result.catalogue.fileName,
    download: !view,
    // Per-domain content: shared caches must key on Host; keep it short so edits show up quickly.
    cacheControl: "public, max-age=300",
  });
}

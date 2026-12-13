import { getCurrentAdmin } from "@/lib/auth/dal";
import { getCataloguePdf } from "@/lib/catalogue/build";
import { allowedDomains } from "@/lib/catalogue/domain";
import { baseUrlForDomain, normalizeDomain } from "@/lib/catalogue/links";
import { servePdf } from "@/lib/catalogue/serve";

// Admin preview of the generated PDF for any of the site's domains (works for inactive catalogues too).
export async function GET(request: Request, ctx: RouteContext<"/admin/catalogue-preview/[id]">) {
  if (!(await getCurrentAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const url = new URL(request.url);
  const domains = await allowedDomains();
  const wanted = normalizeDomain(url.searchParams.get("domain") ?? "");
  const domain = domains.includes(wanted) ? wanted : domains[0];

  const result = await getCataloguePdf(id, domain, baseUrlForDomain(domain));
  if (!result) return new Response("Not found", { status: 404 });
  return servePdf(request, result.file, {
    fileName: result.catalogue.fileName,
    download: url.searchParams.has("download"),
    cacheControl: "private, no-store",
  });
}

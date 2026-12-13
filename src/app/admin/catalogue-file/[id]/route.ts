import { getCurrentAdmin } from "@/lib/auth/dal";
import { sourcePath } from "@/lib/catalogue/build";
import { servePdf } from "@/lib/catalogue/serve";
import { db } from "@/lib/db";

// The uploaded base PDF, for the admin page editor (rendered with pdf.js).
export async function GET(request: Request, ctx: RouteContext<"/admin/catalogue-file/[id]">) {
  if (!(await getCurrentAdmin())) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const c = await db.catalogue.findUnique({ where: { id }, select: { sourcePdf: true, fileName: true } });
  const file = c?.sourcePdf ? sourcePath(c.sourcePdf) : null;
  if (!c || !file) return new Response("Not found", { status: 404 });
  return servePdf(request, file, { fileName: c.fileName, download: false, cacheControl: "private, no-store" });
}

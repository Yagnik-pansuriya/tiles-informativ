import { updateTag } from "next/cache";
import { PDFDocument } from "pdf-lib";
import { getCurrentAdmin } from "@/lib/auth/dal";
import { removeFile, saveSourcePdf } from "@/lib/catalogue/build";
import { TAGS } from "@/lib/cache-tags";
import { db } from "@/lib/db";

const MAX_MB = Number(process.env.MAX_CATALOGUE_MB || 200);

// Uploads (or replaces) the base PDF of a catalogue. QR hotspots are kept.
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return Response.json({ error: "Bad origin" }, { status: 403 });

  const admin = await getCurrentAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const id = String(form.get("catalogueId") ?? "");
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file received" }, { status: 400 });
  if (file.size > MAX_MB * 1024 * 1024) return Response.json({ error: `PDF is larger than ${MAX_MB} MB.` }, { status: 400 });

  const catalogue = await db.catalogue.findUnique({ where: { id } });
  if (!catalogue) return Response.json({ error: "Catalogue not found" }, { status: 404 });

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") return Response.json({ error: "This is not a PDF file." }, { status: 400 });

  let pageCount = 0;
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    pageCount = doc.getPageCount();
  } catch {
    return Response.json({ error: "Could not read this PDF. Try exporting it again (PDF 1.4+, not password protected)." }, { status: 400 });
  }
  if (!pageCount) return Response.json({ error: "The PDF has no pages." }, { status: 400 });

  const sourcePdf = await saveSourcePdf(catalogue.id, bytes);
  const outside = await db.catalogueHotspot.count({ where: { catalogueId: id, page: { gt: pageCount } } });
  await db.catalogue.update({
    where: { id },
    data: { sourcePdf, sourceSize: bytes.length, pageCount, version: { increment: 1 } },
  });
  await removeFile(catalogue.sourcePdf);
  await db.activityLog.create({
    data: { userId: admin.id, action: "upload", entity: "catalogue", entityId: id, summary: `${file.name} (${pageCount} pages)` },
  });
  updateTag(TAGS.catalogues);
  return Response.json({ pageCount, size: bytes.length, hotspotsOutside: outside });
}

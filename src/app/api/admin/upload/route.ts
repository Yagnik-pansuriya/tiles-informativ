import { getCurrentAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { saveUpload, UploadError } from "@/lib/storage";

// Multipart upload endpoint used by the admin media picker.
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) {
    return Response.json({ error: "Bad origin" }, { status: 403 });
  }

  const admin = await getCurrentAdmin();
  if (!admin) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const files = form.getAll("file").filter((f): f is File => f instanceof File);
  if (!files.length) return Response.json({ error: "No file received" }, { status: 400 });

  try {
    const saved = [];
    for (const file of files) saved.push(await saveUpload(file, String(form.get("alt") ?? "")));
    await db.activityLog.create({
      data: { userId: admin.id, action: "upload", entity: "media", summary: saved.map((s) => s.fileName).join(", ") },
    });
    return Response.json({ files: saved });
  } catch (error) {
    const message = error instanceof UploadError ? error.message : "Upload failed";
    if (!(error instanceof UploadError)) console.error(error);
    return Response.json({ error: message }, { status: 400 });
  }
}

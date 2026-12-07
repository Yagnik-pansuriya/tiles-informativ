import MediaManager from "@/components/admin/MediaManager";
import { PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function MediaAdmin() {
  const rows = await db.mediaAsset.findMany({ orderBy: { createdAt: "desc" } });
  const items = rows.map(({ id, url, fileName, kind, size, alt, mimeType }) => ({ id, url, fileName, kind, size, alt, mimeType }));
  return (
    <>
      <PageTitle title="Media library" description={`Images are converted to WebP automatically. Max upload size: ${process.env.MAX_UPLOAD_MB || 80} MB.`} />
      <MediaManager items={items} />
    </>
  );
}

import { stripEmphasis } from "@/lib/emphasis";
import Link from "next/link";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { Badge, EmptyState, PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";
import { deleteHeroAction, moveHeroAction, toggleHeroAction } from "../../_actions/hero";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

const TYPE_TONE = { IMAGE: "neutral", VIDEO: "blue", MODEL: "green" } as const;

export default async function HeroAdmin() {
  const slides = await db.heroSlide.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <PageTitle
        title="Hero banners"
        description="Slides shown at the top of the home page. Use images, videos or live 3D models."
        actions={
          <Link href="/admin/hero/new" className="a-btn a-btn-primary">
            + New slide
          </Link>
        }
      />
      {slides.length === 0 ? (
        <EmptyState title="No hero slides" description="Add at least one slide for the home page banner." action={<Link href="/admin/hero/new" className="a-btn a-btn-primary">+ New slide</Link>} />
      ) : (
        <ol className="space-y-3">
          {slides.map((s, i) => {
            const preview = s.mediaType === "IMAGE" ? s.mediaUrl : s.posterUrl;
            return (
              <li key={s.id} className="a-card flex flex-col gap-4 p-3 sm:flex-row sm:items-center">
                <Link href={`/admin/hero/${s.id}`} className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg bg-black sm:w-48">
                  {s.mediaType === "VIDEO" && s.mediaUrl && !preview ? (
                    <video src={s.mediaUrl} muted className="h-full w-full object-cover" />
                  ) : preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="grid h-full place-items-center text-xs text-muted">{s.mediaType}</span>
                  )}
                  <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 text-xs text-white">{i + 1}</span>
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/hero/${s.id}`} className="font-medium hover:text-primary">
                      {stripEmphasis(s.title)}
                    </Link>
                    <Badge tone={TYPE_TONE[s.mediaType as keyof typeof TYPE_TONE] ?? "neutral"}>{s.mediaType}</Badge>
                    {!s.isActive && <Badge tone="amber">Hidden</Badge>}
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-muted">{s.subtitle}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(["up", "down"] as const).map((dir) => (
                    <form key={dir} action={moveHeroAction}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="dir" value={dir} />
                      <button className="a-btn !px-2.5 !py-1.5" disabled={(dir === "up" && i === 0) || (dir === "down" && i === slides.length - 1)} aria-label={`Move ${dir}`}>
                        {dir === "up" ? "↑" : "↓"}
                      </button>
                    </form>
                  ))}
                  <form action={toggleHeroAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <button className="a-btn !py-1.5">{s.isActive ? "Hide" : "Show"}</button>
                  </form>
                  <Link href={`/admin/hero/${s.id}`} className="a-btn !py-1.5">
                    Edit
                  </Link>
                  <form action={deleteHeroAction}>
                    <input type="hidden" name="id" value={s.id} />
                    <ConfirmButton className="a-btn a-btn-danger !py-1.5" confirm="Delete this slide?">
                      Delete
                    </ConfirmButton>
                  </form>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import HeroForm from "@/components/admin/HeroForm";
import { PageTitle } from "@/components/admin/ui";
import { db } from "@/lib/db";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function EditHero({ params, searchParams }: PageProps<"/admin/hero/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const slide = await db.heroSlide.findUnique({ where: { id } });
  if (!slide) notFound();
  const { createdAt: _c, updatedAt: _u, order: _o, ...value } = slide;
  return (
    <>
      <PageTitle title="Edit hero slide" actions={<Link href="/admin/hero" className="a-btn">← All slides</Link>} />
      {sp.created && <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">Slide created.</p>}
      <HeroForm slide={value} />
    </>
  );
}

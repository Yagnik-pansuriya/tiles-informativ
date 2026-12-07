import Link from "next/link";
import HeroForm from "@/components/admin/HeroForm";
import { PageTitle } from "@/components/admin/ui";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default function NewHero() {
  return (
    <>
      <PageTitle title="New hero slide" actions={<Link href="/admin/hero" className="a-btn">← All slides</Link>} />
      <HeroForm
        slide={{ eyebrow: "", title: "", subtitle: "", mediaType: "IMAGE", mediaUrl: null, posterUrl: null, ctaLabel: "Explore products", ctaHref: "/products", overlayOpacity: 0.45, align: "left", isActive: true }}
      />
    </>
  );
}

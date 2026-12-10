import { Suspense } from "react";
import Sidebar from "@/components/admin/Sidebar";
import { requireAdmin } from "@/lib/auth/dal";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

async function Shell({ children }: { children: React.ReactNode }) {
  const [admin, { brand }] = await Promise.all([requireAdmin(), getSettings()]);
  return (
    <>
      <Sidebar name={admin.name} email={admin.email} role={admin.role} siteName={brand.siteName} />
      <div className="min-w-0 lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:py-6 md:px-8 md:py-10">{children}</div>
      </div>
    </>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="grid min-h-dvh place-items-center text-sm text-muted">Loading admin…</div>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

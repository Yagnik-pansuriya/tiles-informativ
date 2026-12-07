import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LoginForm from "@/components/admin/LoginForm";
import { getCurrentAdmin } from "@/lib/auth/dal";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Sign in" };

async function Brand() {
  const { brand } = await getSettings();
  return <p className="font-[family-name:var(--f-cormorant)] text-3xl tracking-[0.18em]">{brand.siteName}</p>;
}

async function LoginGate({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  if (await getCurrentAdmin()) redirect("/admin");
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,color-mix(in_oklab,var(--primary)_18%,transparent),transparent_70%)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 text-center">
          <Brand />
          <p className="mt-2 text-sm text-muted">Admin panel</p>
        </div>
        <div className="a-card p-6 shadow-2xl">
          <Suspense fallback={<div className="h-56" />}>
            <LoginGate searchParams={searchParams} />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-xs text-muted">Protected area · sessions expire after 12 hours</p>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LoginForm from "@/components/admin/LoginForm";
import { BrandMark } from "@/components/site/Header";
import { getCurrentAdmin } from "@/lib/auth/dal";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Sign in" };

async function Brand() {
  const { brand } = await getSettings();
  return (
    <div className="flex items-center gap-2.5">
      <BrandMark className="h-9 w-9" />
      <p className="text-lg font-semibold tracking-[0.08em]">{brand.siteName}</p>
    </div>
  );
}

async function LoginGate({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  if (await getCurrentAdmin()) redirect("/admin");
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      {/* Visual panel */}
      <div className="relative m-3 hidden overflow-hidden rounded-3xl bg-[#ece8e1] lg:block">
        <Image src="/seed/hero/hero-1.jpg" alt="" fill priority sizes="50vw" className="object-cover object-[65%_50%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#f5f3ef] via-[#f5f3ef]/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <p className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-[#14171a]">
            Manage products, collections and every word of your website.
          </p>
          <p className="mt-3 text-sm text-[#14171a]/60">Changes go live instantly.</p>
        </div>
      </div>

      {/* Form */}
      <div className="relative grid place-items-center overflow-hidden px-4 py-12">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_70%_0%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_70%)]" />
        <div className="relative w-full max-w-sm">
          <Suspense fallback={<div className="h-9" />}>
            <Brand />
          </Suspense>
          <h1 className="mt-10 text-3xl font-semibold tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm text-muted">Sign in to the admin panel to continue.</p>
          <div className="a-card mt-8 p-6">
            <Suspense fallback={<div className="h-56" />}>
              <LoginGate searchParams={searchParams} />
            </Suspense>
          </div>
          <p className="mt-6 text-center text-xs text-muted">Protected area · sessions expire after 12 hours</p>
        </div>
      </div>
    </main>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import clsx from "clsx";
import {
  FileText,
  Home,
  Image as ImageIcon,
  Images,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Palette,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/admin/_actions/auth";

const GROUPS = [
  {
    label: "Content",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Collections", icon: LayoutGrid },
      { href: "/admin/hero", label: "Hero banners", icon: Images },
      { href: "/admin/media", label: "Media library", icon: ImageIcon },
    ],
  },
  {
    label: "Website",
    items: [
      { href: "/admin/appearance", label: "Brand & theme", icon: Palette },
      { href: "/admin/homepage", label: "Home page", icon: Home },
      { href: "/admin/pages", label: "About & contact", icon: FileText },
      { href: "/admin/seo", label: "SEO", icon: Search },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/admin/users", label: "Admin users", icon: ShieldCheck, superOnly: true },
      { href: "/admin/account", label: "My account", icon: User },
    ],
  },
];

export default function Sidebar({ name, email, role, siteName }: { name: string; email: string; role: string; siteName: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Close the menu when the route changes (state reset during render, no effect needed).
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link href="/admin" className="flex items-center gap-2 text-[0.95rem] font-semibold tracking-[0.08em]">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-[0.7rem] text-on-primary">{siteName.slice(0, 1)}</span>
          {siteName}
        </Link>
        <a href="/" target="_blank" className="rounded-md border border-line px-2 py-1 text-[0.65rem] text-muted hover:text-fg">
          View site ↗
        </a>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted/70">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items
                .filter((i) => !("superOnly" in i && i.superOnly) || role === "SUPER_ADMIN")
                .map(({ href, label, icon: Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className={clsx(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition",
                        isActive(href) ? "bg-primary/10 font-medium text-primary" : "text-fg/70 hover:bg-fg/5 hover:text-fg",
                      )}
                    >
                      <Icon className="h-4 w-4" strokeWidth={1.7} />
                      {label}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line p-4">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-muted">{email}</p>
        <form action={logoutAction} className="mt-3">
          <button type="submit" className="a-btn w-full !justify-start">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:hidden">
        <span className="text-[0.95rem] font-semibold tracking-[0.08em]">{siteName}</span>
        <button type="button" className="a-btn !p-2" onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-surface lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-line bg-surface">
            <button type="button" className="a-btn absolute right-3 top-4 !p-1.5" onClick={() => setOpen(false)} aria-label="Close menu">
              <X className="h-4 w-4" />
            </button>
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}

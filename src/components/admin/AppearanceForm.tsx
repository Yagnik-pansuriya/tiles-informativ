"use client";

import clsx from "clsx";
import { FONT_LABELS, FONT_OPTIONS, type FontKey, type SiteSettings } from "@/lib/settings-schema";
import MediaPicker from "./MediaPicker";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

type Theme = SiteSettings["theme"];

const PRESETS: { name: string; theme: Partial<Theme> }[] = [
  { name: "Porcelain Aqua", theme: { mode: "light", background: "#f5f3ef", surface: "#ffffff", foreground: "#14171a", muted: "#6b6964", primary: "#0f6b78", accent: "#c98a5e" } },
  { name: "Noir Brass", theme: { mode: "dark", background: "#0b0c0e", surface: "#15171b", foreground: "#f3efe8", muted: "#9a958c", primary: "#d6b98c", accent: "#7fb2c9" } },
  { name: "Ivory Stone", theme: { mode: "light", background: "#f4f1ec", surface: "#ffffff", foreground: "#1d1c1a", muted: "#78736b", primary: "#9a7442", accent: "#4b6f80" } },
  { name: "Ocean Slate", theme: { mode: "dark", background: "#0a1116", surface: "#111b22", foreground: "#e8f0f3", muted: "#8aa0ab", primary: "#7fc4d9", accent: "#d6b98c" } },
  { name: "Terracotta Sand", theme: { mode: "light", background: "#efe7dc", surface: "#f8f3ec", foreground: "#2b211b", muted: "#857565", primary: "#b9694b", accent: "#6f8a6b" } },
  { name: "Graphite Sage", theme: { mode: "dark", background: "#111312", surface: "#1a1d1b", foreground: "#ecefe9", muted: "#959c94", primary: "#a9bfa2", accent: "#d6b98c" } },
];

const COLORS: { key: keyof Theme; label: string }[] = [
  { key: "background", label: "Background" },
  { key: "surface", label: "Surface (cards)" },
  { key: "foreground", label: "Text" },
  { key: "muted", label: "Muted text" },
  { key: "primary", label: "Primary / brand" },
  { key: "accent", label: "Accent" },
];

const fontCss = (k: FontKey) => `var(--f-${k})`;

export default function AppearanceForm({ initial }: { initial: Pick<SiteSettings, "brand" | "theme"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => {
        const t = v.theme;
        const applyPreset = (p: Partial<Theme>) => (Object.keys(p) as (keyof Theme)[]).forEach((k) => update("theme", k, p[k] as never));
        return (
          <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
            <div className="space-y-6">
              <Card title="Brand" description="Name and logo appear in the header, footer, titles and structured data.">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Site / brand name">
                    <input className="a-input" value={v.brand.siteName} onChange={(e) => update("brand", "siteName", e.target.value)} />
                  </Field>
                  <Field label="Tagline">
                    <input className="a-input" value={v.brand.tagline} onChange={(e) => update("brand", "tagline", e.target.value)} />
                  </Field>
                  <Field label="Footer text" className="sm:col-span-2">
                    <textarea className="a-input" rows={2} value={v.brand.footerText} onChange={(e) => update("brand", "footerText", e.target.value)} />
                  </Field>
                  <Field label="Logo (optional)" hint="Transparent PNG/WebP. If empty, the brand name is shown as a wordmark.">
                    <MediaPicker kind="image" value={v.brand.logoUrl} onChange={(u) => update("brand", "logoUrl", u)} aspect="aspect-[3/1]" />
                  </Field>
                  <Field label="Favicon (optional)" hint="Square PNG, 512×512.">
                    <MediaPicker kind="image" value={v.brand.faviconUrl} onChange={(u) => update("brand", "faviconUrl", u)} aspect="aspect-[3/1]" />
                  </Field>
                </div>
              </Card>

              <Card title="Colour presets" description="Start from a preset, then fine-tune below.">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {PRESETS.map((p) => (
                    <button key={p.name} type="button" onClick={() => applyPreset(p.theme)} className="rounded-xl border border-line p-2 text-left transition hover:border-primary/50">
                      <div className="flex h-10 overflow-hidden rounded-lg">
                        {(["background", "surface", "primary", "accent"] as const).map((k) => (
                          <span key={k} className="flex-1" style={{ background: p.theme[k] as string }} />
                        ))}
                      </div>
                      <p className="mt-2 text-xs">{p.name}</p>
                    </button>
                  ))}
                </div>
              </Card>

              <Card title="Colours">
                <div className="grid gap-4 sm:grid-cols-3">
                  {COLORS.map(({ key, label }) => (
                    <Field key={key} label={label}>
                      <div className="flex gap-2">
                        <input type="color" className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-transparent" value={t[key] as string} onChange={(e) => update("theme", key, e.target.value as never)} />
                        <input className="a-input font-mono text-xs" value={t[key] as string} onChange={(e) => update("theme", key, e.target.value as never)} />
                      </div>
                    </Field>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-line p-1 sm:w-64">
                  {(["dark", "light"] as const).map((m) => (
                    <button key={m} type="button" onClick={() => update("theme", "mode", m)} className={clsx("rounded-lg py-1.5 text-xs capitalize", t.mode === m ? "bg-fg/15" : "text-muted")}>
                      {m} mode
                    </button>
                  ))}
                </div>
              </Card>

              <Card title="Typography & shape">
                <div className="grid gap-4 sm:grid-cols-2">
                  {(["fontHeading", "fontBody"] as const).map((key) => (
                    <Field key={key} label={key === "fontHeading" ? "Heading font" : "Body font"}>
                      <select className="a-input" value={t[key]} onChange={(e) => update("theme", key, e.target.value as FontKey)}>
                        {FONT_OPTIONS.map((f) => (
                          <option key={f} value={f}>
                            {FONT_LABELS[f]}
                          </option>
                        ))}
                      </select>
                      <p className="mt-2 truncate text-2xl" style={{ fontFamily: fontCss(t[key]) }}>
                        Ceramic, sculpted
                      </p>
                    </Field>
                  ))}
                  <Field label={`Corner radius · ${t.radius}px`} className="sm:col-span-2">
                    <input type="range" min={0} max={40} value={t.radius} onChange={(e) => update("theme", "radius", Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                  </Field>
                </div>
              </Card>

              <Card title="Motion & effects">
                <div className="grid gap-3 sm:grid-cols-3">
                  {(
                    [
                      ["enable3d", "3D models", "Live three.js viewers & scroll stories"],
                      ["smoothScroll", "Smooth scrolling", "Inertia scrolling (Lenis)"],
                      ["grain", "Film grain", "Subtle texture overlay"],
                    ] as const
                  ).map(([key, label, desc]) => (
                    <label key={key} className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-line p-3.5">
                      <span>
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="text-xs text-muted">{desc}</span>
                      </span>
                      <input type="checkbox" checked={t[key]} onChange={(e) => update("theme", key, e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--primary)]" />
                    </label>
                  ))}
                </div>
              </Card>
            </div>

            {/* Live preview */}
            <aside className="xl:sticky xl:top-4 xl:self-start">
              <p className="mb-2 text-xs text-muted">Live preview</p>
              <div className="overflow-hidden rounded-2xl border border-line" style={{ background: t.background, color: t.foreground, fontFamily: fontCss(t.fontBody) }}>
                <div className="flex items-center justify-between px-5 py-4">
                  <span style={{ fontFamily: fontCss(t.fontHeading) }} className="text-lg tracking-[0.15em]">
                    {v.brand.siteName}
                  </span>
                  <span className="rounded-full px-3 py-1 text-[0.65rem] font-semibold" style={{ background: t.primary, color: t.background }}>
                    Visit showroom
                  </span>
                </div>
                <div className="px-5 pb-6 pt-8">
                  <p className="text-[0.6rem] uppercase tracking-[0.3em]" style={{ color: t.primary }}>
                    New collection
                  </p>
                  <p className="mt-2 text-4xl leading-none" style={{ fontFamily: fontCss(t.fontHeading) }}>
                    Ceramic, sculpted for calm
                  </p>
                  <p className="mt-3 text-xs" style={{ color: t.muted }}>
                    {v.brand.tagline}
                  </p>
                  <div className="mt-5 grid grid-cols-2 gap-3">
                    {[0, 1].map((i) => (
                      <div key={i} className="p-3" style={{ background: t.surface, borderRadius: t.radius }}>
                        <div className="aspect-[4/3]" style={{ background: `linear-gradient(135deg, ${t.primary}33, ${t.accent}33)`, borderRadius: Math.max(0, t.radius - 6) }} />
                        <p className="mt-2 text-sm" style={{ fontFamily: fontCss(t.fontHeading) }}>
                          {i ? "Arc Mixer" : "Orbit Basin"}
                        </p>
                        <p className="text-[0.65rem]" style={{ color: t.muted }}>
                          Vitreous china
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </aside>
          </div>
        );
      }}
    </SettingsForm>
  );
}

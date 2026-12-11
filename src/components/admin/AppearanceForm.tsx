"use client";

import clsx from "clsx";
import { FONT_LABELS, FONT_OPTIONS, type FontKey, type SiteSettings } from "@/lib/settings-schema";
import { matchPreset, THEME_PRESETS, type ThemePreset } from "@/lib/theme-presets";
import MediaPicker from "./MediaPicker";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

type Theme = SiteSettings["theme"];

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
        // Derived from the actual values, so themes saved before presets existed show correctly too.
        const activePreset = matchPreset(t);
        const applyPreset = (p: ThemePreset) => {
          (Object.keys(p.theme) as (keyof Theme)[]).forEach((k) => update("theme", k, p.theme[k as keyof ThemePreset["theme"]] as never));
          update("theme", "preset", p.id);
        };
        // Hand-editing a colour, font or radius detaches the theme from its preset.
        const edit = <K extends keyof Theme>(key: K, value: Theme[K]) => {
          update("theme", key, value);
          update("theme", "preset", "custom");
        };
        return (
          <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
            <div className="min-w-0 space-y-6">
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

              <Card title="Theme presets" description="Complete looks: colours, font pairing and corner style. Pick one, then fine-tune below if you like.">
                <div className="mb-5">
                  <p className="mb-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">Selloza logo themes</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">
                    {THEME_PRESETS.filter((p) => p.group === "brand").map((p) => (
                      <PresetCard key={p.id} preset={p} active={activePreset === p.id} onPick={() => applyPreset(p)} />
                    ))}
                  </div>
                </div>
                {(["dark", "light"] as const).map((mode) => (
                  <div key={mode} className="mb-5 last:mb-0">
                    <p className="mb-2.5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-muted">{mode} themes</p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-5">
                      {THEME_PRESETS.filter((p) => !p.group && p.theme.mode === mode).map((p) => (
                        <PresetCard key={p.id} preset={p} active={activePreset === p.id} onPick={() => applyPreset(p)} />
                      ))}
                    </div>
                  </div>
                ))}
                {activePreset === "custom" && <p className="mt-4 text-xs text-muted">Current theme: custom (edited by hand).</p>}
              </Card>

              <Card title="Colours">
                <div className="grid gap-4 sm:grid-cols-3">
                  {COLORS.map(({ key, label }) => (
                    <Field key={key} label={label}>
                      <div className="flex gap-2">
                        <input type="color" className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-transparent" value={t[key] as string} onChange={(e) => edit(key, e.target.value as never)} />
                        <input className="a-input font-mono text-xs" value={t[key] as string} onChange={(e) => edit(key, e.target.value as never)} />
                      </div>
                    </Field>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-line p-1 sm:w-64">
                  {(["dark", "light"] as const).map((m) => (
                    <button key={m} type="button" onClick={() => edit("mode", m)} className={clsx("rounded-lg py-1.5 text-xs capitalize", t.mode === m ? "bg-primary text-white" : "text-muted")}>
                      {m} mode
                    </button>
                  ))}
                </div>
              </Card>

              <Card title="Typography & shape">
                <div className="grid gap-4 sm:grid-cols-2">
                  {(["fontHeading", "fontBody"] as const).map((key) => (
                    <Field key={key} label={key === "fontHeading" ? "Heading font" : "Body font"}>
                      <select className="a-input" value={t[key]} onChange={(e) => edit(key, e.target.value as FontKey)}>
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
                    <input type="range" min={0} max={40} value={t.radius} onChange={(e) => edit("radius", Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                  </Field>
                </div>
              </Card>

              <Card title="Motion & effects">
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      ["enable3d", "3D models", "Live three.js viewers & scroll stories"],
                      ["grain", "Film grain", "Subtle texture overlay"],
                      ["cursor", "Custom cursor", "Animated cursor on desktop"],
                      ["preloader", "Intro loader", "Brand animation on first visit"],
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
                <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
                  <span style={{ fontFamily: fontCss(t.fontHeading) }} className="min-w-0 truncate text-lg tracking-[0.15em]">
                    {v.brand.siteName}
                  </span>
                  <span className="shrink-0 rounded-full px-3 py-1 text-[0.65rem] font-semibold" style={{ background: t.primary, color: t.background }}>
                    Visit showroom
                  </span>
                </div>
                <div className="px-4 pb-6 pt-8 sm:px-5">
                  <p className="text-[0.6rem] uppercase tracking-[0.3em]" style={{ color: t.primary }}>
                    New collection
                  </p>
                  <p className="mt-2 text-3xl leading-none sm:text-4xl" style={{ fontFamily: fontCss(t.fontHeading) }}>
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

function PresetCard({ preset, active, onPick }: { preset: ThemePreset; active: boolean; onPick: () => void }) {
  const p = preset.theme;
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={clsx(
        "group overflow-hidden rounded-xl border text-left transition hover:-translate-y-0.5 hover:shadow-lg",
        active ? "border-primary ring-2 ring-primary/30" : "border-line",
      )}
    >
      <div className="relative h-24 p-3" style={{ background: p.background, color: p.foreground }}>
        <p className="truncate text-xl leading-none" style={{ fontFamily: fontCss(p.fontHeading) }}>
          Aa Ceramic
        </p>
        <p className="mt-1 truncate text-[0.6rem]" style={{ color: p.muted, fontFamily: fontCss(p.fontBody) }}>
          Sculpted for calm
        </p>
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-1.5">
          <span className="h-4 flex-1 rounded-full" style={{ background: p.surface, border: `1px solid ${p.muted}33` }} />
          <span className="h-4 w-4 rounded-full" style={{ background: p.accent }} />
          <span className="rounded-full px-2 py-0.5 text-[0.55rem] font-semibold" style={{ background: p.primary, color: p.background, borderRadius: Math.max(p.radius, 2) }}>
            View
          </span>
        </div>
      </div>
      <div className="border-t border-line bg-white px-3 py-2">
        <p className="flex items-center justify-between text-xs font-medium">
          {preset.name}
          {active && <span className="text-[0.6rem] font-semibold text-primary">ACTIVE</span>}
        </p>
        <p className="truncate text-[0.65rem] text-muted">{preset.vibe}</p>
      </div>
    </button>
  );
}

"use client";

import { useState } from "react";
import clsx from "clsx";
import MediaPicker from "./MediaPicker";

function Meter({ length, min, max }: { length: number; min: number; max: number }) {
  const tone = length === 0 ? "text-muted" : length < min ? "text-amber-700" : length > max ? "text-red-600" : "text-emerald-700";
  const hint = length === 0 ? "uses fallback" : length < min ? "a bit short" : length > max ? "may be cut off" : "good length";
  return (
    <span className={clsx("text-[0.7rem]", tone)}>
      {length} chars · {hint}
    </span>
  );
}

// SEO editor: title / description / keywords / social image / canonical / noindex,
// with a live Google result preview and length guidance.
export default function SeoPanel({
  defaults,
  fallbackTitle,
  fallbackDescription,
  path,
  siteUrl,
  showCanonical = true,
  errors,
}: {
  defaults: { seoTitle?: string | null; seoDescription?: string | null; seoKeywords?: string | null; ogImage?: string | null; canonicalUrl?: string | null; noIndex?: boolean };
  fallbackTitle: string;
  fallbackDescription: string;
  path: string;
  siteUrl: string;
  showCanonical?: boolean;
  errors?: Record<string, string>;
}) {
  const [title, setTitle] = useState(defaults.seoTitle ?? "");
  const [description, setDescription] = useState(defaults.seoDescription ?? "");
  const [keywords, setKeywords] = useState<string[]>(
    (defaults.seoKeywords ?? "")
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean),
  );
  const [draft, setDraft] = useState("");

  const addKeyword = (raw: string) => {
    const parts = raw.split(",").map((k) => k.trim()).filter(Boolean);
    if (parts.length) setKeywords((k) => [...new Set([...k, ...parts])]);
    setDraft("");
  };

  const shownTitle = title || fallbackTitle;
  const shownDesc = description || fallbackDescription;
  const host = siteUrl.replace(/^https?:\/\//, "");

  return (
    <div className="space-y-5">
      {/* Google preview */}
      <div className="rounded-xl border border-line bg-white p-4 text-left">
        <p className="text-[0.7rem] uppercase tracking-widest text-neutral-500">Google preview</p>
        <p className="mt-2 truncate text-xs text-neutral-600">
          {host}
          {path.split("/").filter(Boolean).map((seg) => ` › ${seg}`)}
        </p>
        <p className="mt-1 line-clamp-1 text-lg leading-snug text-[#1a0dab]">{shownTitle}</p>
        <p className="mt-1 line-clamp-2 text-sm text-neutral-700">{shownDesc}</p>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="a-label">Meta title</label>
          <Meter length={title.length} min={30} max={60} />
        </div>
        <input name="seoTitle" className="a-input" value={title} placeholder={fallbackTitle} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!errors?.seoTitle || undefined} />
        {errors?.seoTitle && <p className="mt-1 text-xs text-red-400">{errors.seoTitle}</p>}
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label className="a-label">Meta description</label>
          <Meter length={description.length} min={110} max={160} />
        </div>
        <textarea name="seoDescription" rows={3} className="a-input" value={description} placeholder={fallbackDescription} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div>
        <label className="a-label">Focus keywords</label>
        <input type="hidden" name="seoKeywords" value={keywords.join(", ")} />
        <div className="a-input flex flex-wrap items-center gap-1.5 !py-1.5">
          {keywords.map((k) => (
            <span key={k} className="inline-flex items-center gap-1 rounded-md bg-primary/15 px-2 py-0.5 text-xs text-primary">
              {k}
              <button type="button" onClick={() => setKeywords((all) => all.filter((x) => x !== k))} aria-label={`Remove ${k}`}>
                ×
              </button>
            </span>
          ))}
          <input
            className="min-w-[8rem] flex-1 bg-transparent py-1 text-sm outline-none"
            value={draft}
            placeholder={keywords.length ? "" : "Type a keyword and press Enter"}
            onChange={(e) => (e.target.value.includes(",") ? addKeyword(e.target.value) : setDraft(e.target.value))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addKeyword(draft);
              }
              if (e.key === "Backspace" && !draft) setKeywords((k) => k.slice(0, -1));
            }}
            onBlur={() => addKeyword(draft)}
          />
        </div>
        <p className="mt-1.5 text-xs text-muted">Used for the keywords meta tag and to check the title/description cover your main terms.</p>
        {keywords.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2 text-[0.7rem]">
            {keywords.slice(0, 6).map((k) => {
              const inTitle = shownTitle.toLowerCase().includes(k.toLowerCase());
              const inDesc = shownDesc.toLowerCase().includes(k.toLowerCase());
              return (
                <li key={k} className={clsx("rounded-md px-2 py-0.5", inTitle || inDesc ? "bg-emerald-500/10 text-emerald-700" : "bg-amber-500/10 text-amber-700")}>
                  “{k}” {inTitle ? "in title" : inDesc ? "in description" : "not used yet"}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div>
        <label className="a-label">Social share image (Open Graph)</label>
        <MediaPicker name="ogImage" kind="image" defaultValue={defaults.ogImage} aspect="aspect-[1200/630]" />
        <p className="mt-1.5 text-xs text-muted">1200 × 630 recommended. Falls back to the cover image, then the site default.</p>
      </div>

      {showCanonical && (
        <div>
          <label className="a-label">Canonical URL (optional)</label>
          <input name="canonicalUrl" className="a-input" defaultValue={defaults.canonicalUrl ?? ""} placeholder={`${siteUrl}${path}`} aria-invalid={!!errors?.canonicalUrl || undefined} />
          {errors?.canonicalUrl && <p className="mt-1 text-xs text-red-400">{errors.canonicalUrl}</p>}
        </div>
      )}

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" name="noIndex" defaultChecked={defaults.noIndex} className="h-4 w-4 accent-[var(--primary)]" />
        Hide from search engines (noindex)
      </label>
    </div>
  );
}

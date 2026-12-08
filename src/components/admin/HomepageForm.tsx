"use client";

import clsx from "clsx";
import { HOME_SECTION_LABELS, type SiteSettings } from "@/lib/settings-schema";
import MediaPicker from "./MediaPicker";
import Repeater from "./Repeater";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

export default function HomepageForm({ initial }: { initial: Pick<SiteSettings, "home"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => {
        const h = v.home;
        const text = (key: keyof typeof h, label: string, rows = 0) => (
          <Field label={label} hint={/title/i.test(String(key)) ? "Wrap a word in *asterisks* to highlight it." : undefined}>
            {rows ? (
              <textarea className="a-input" rows={rows} value={h[key] as string} onChange={(e) => update("home", key, e.target.value as never)} />
            ) : (
              <input className="a-input" value={h[key] as string} onChange={(e) => update("home", key, e.target.value as never)} />
            )}
          </Field>
        );
        const move = (i: number, d: number) => {
          const next = [...h.sections];
          const j = i + d;
          if (j < 0 || j >= next.length) return;
          [next[i], next[j]] = [next[j], next[i]];
          update("home", "sections", next);
        };
        return (
          <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
            <Card title="Section order" description="The hero banner is always first. Reorder or hide the rest.">
              <ol className="space-y-2">
                {h.sections.map((s, i) => (
                  <li key={s.id} className={clsx("flex items-center gap-2 rounded-xl border border-line p-2.5", !s.enabled && "opacity-50")}>
                    <span className="w-5 text-center text-xs text-muted">{i + 1}</span>
                    <span className="flex-1 text-sm">{HOME_SECTION_LABELS[s.id]}</span>
                    <button type="button" className="a-btn !px-2 !py-1" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                      ↑
                    </button>
                    <button type="button" className="a-btn !px-2 !py-1" onClick={() => move(i, 1)} disabled={i === h.sections.length - 1} aria-label="Move down">
                      ↓
                    </button>
                    <input
                      type="checkbox"
                      checked={s.enabled}
                      onChange={(e) => update("home", "sections", h.sections.map((x) => (x.id === s.id ? { ...x, enabled: e.target.checked } : x)))}
                      className="h-4 w-4 accent-[var(--primary)]"
                      aria-label={`Show ${HOME_SECTION_LABELS[s.id]}`}
                    />
                  </li>
                ))}
              </ol>
            </Card>

            <div className="space-y-6">
              <Card title="Marquee strip">
                <Repeater
                  defaultValue={h.marqueeItems.map((text) => ({ text }))}
                  onChange={(rows) => update("home", "marqueeItems", rows.map((r) => r.text).filter(Boolean))}
                  fields={[{ key: "text", label: "Text" }]}
                  addLabel="Add item"
                  columns={1}
                />
              </Card>
              <Card title="3D showcase" description="Shows your Featured products. Mark products as Featured in Products.">
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("showcaseEyebrow", "Eyebrow")}
                  {text("showcaseTitle", "Title")}
                </div>
              </Card>
              <Card title="Collections grid">
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("categoriesTitle", "Title")}
                  {text("categoriesSubtitle", "Subtitle")}
                </div>
              </Card>
              <Card title="Brand story">
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("storyEyebrow", "Eyebrow")}
                  {text("storyTitle", "Title")}
                  <div className="sm:col-span-2">{text("storyBody", "Body", 4)}</div>
                  <Field label="Image" className="sm:col-span-2">
                    <MediaPicker kind="image" value={h.storyImage} onChange={(u) => update("home", "storyImage", u)} aspect="aspect-[16/7]" />
                  </Field>
                </div>
              </Card>
              <Card title="Gallery & stats">
                <div className="space-y-4">
                  {text("galleryTitle", "Horizontal gallery title")}
                  <Repeater
                    defaultValue={h.stats}
                    onChange={(rows) => update("home", "stats", rows.map((r) => ({ value: r.value ?? "", label: r.label ?? "" })))}
                    fields={[
                      { key: "value", label: "Number", placeholder: "25+" },
                      { key: "label", label: "Label", placeholder: "Years of craft" },
                    ]}
                    addLabel="Add stat"
                    max={6}
                  />
                </div>
              </Card>
              <Card title="Call to action">
                <div className="grid gap-4 sm:grid-cols-2">
                  {text("ctaTitle", "Title")}
                  {text("ctaLabel", "Button label")}
                  <div className="sm:col-span-2">{text("ctaBody", "Text", 2)}</div>
                  {text("ctaHref", "Button link")}
                </div>
              </Card>
            </div>
          </div>
        );
      }}
    </SettingsForm>
  );
}

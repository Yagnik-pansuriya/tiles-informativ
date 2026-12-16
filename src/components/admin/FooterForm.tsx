"use client";

import type { SiteSettings } from "@/lib/settings-schema";
import Repeater from "./Repeater";
import SettingsForm, { type Update } from "./SettingsForm";
import { Card, Field } from "./ui";

type Footer = SiteSettings["footer"];

function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line p-3.5 transition hover:bg-fg/[0.03]">
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-5 w-9 rounded-full bg-fg/15 transition peer-checked:bg-primary" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

export default function FooterForm({ initial }: { initial: Pick<SiteSettings, "footer" | "brand"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => {
        const f = v.footer;
        const set: <K extends keyof Footer>(key: K, value: Footer[K]) => void = (key, value) => (update as Update)("footer", key, value);
        return (
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="min-w-0 space-y-6">
              <Card title="Call to action" description="The big headline and round button at the top of the footer.">
                <div className="space-y-4">
                  <Switch label="Show call to action" checked={f.showCta} onChange={(c) => set("showCta", c)} />
                  <Field label="Small label above">
                    <input className="a-input" value={f.ctaEyebrow} onChange={(e) => set("ctaEyebrow", e.target.value)} disabled={!f.showCta} />
                  </Field>
                  <Field label="Headline" hint="Wrap words in *stars* to highlight them, e.g. Planning a washroom? *Come and see it.*">
                    <textarea className="a-input" rows={2} value={f.ctaTitle} onChange={(e) => set("ctaTitle", e.target.value)} disabled={!f.showCta} />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Button text">
                      <input className="a-input" value={f.ctaLabel} onChange={(e) => set("ctaLabel", e.target.value)} disabled={!f.showCta} />
                    </Field>
                    <Field label="Button link" hint="A page path like /contact, or a full URL.">
                      <input className="a-input" value={f.ctaHref} onChange={(e) => set("ctaHref", e.target.value)} disabled={!f.showCta} />
                    </Field>
                  </div>
                </div>
              </Card>

              <Card title="Brand column" description="Logo (from Brand & theme), a short text and social icons.">
                <div className="space-y-4">
                  <Field label="Footer text" hint="Also printed on the downloadable catalogue PDF.">
                    <textarea className="a-input" rows={3} value={v.brand.footerText} onChange={(e) => update("brand", "footerText", e.target.value)} />
                  </Field>
                  <Switch
                    label="Show social icons"
                    description="Links are set in About & contact → Social links."
                    checked={f.showSocial}
                    onChange={(c) => set("showSocial", c)}
                  />
                </div>
              </Card>

              <Card title="Bottom bar">
                <div className="space-y-4">
                  <Field label="Copyright line" hint="{year} becomes the current year and {site} the site name. Leave empty to hide.">
                    <input className="a-input" value={f.copyright} onChange={(e) => set("copyright", e.target.value)} />
                  </Field>
                  <Field label="Right-side text" hint="{tagline} becomes the brand tagline. Leave empty to hide.">
                    <input className="a-input" value={f.bottomText} onChange={(e) => set("bottomText", e.target.value)} />
                  </Field>
                  <Switch label="Show “back to top” button" checked={f.showBackToTop} onChange={(c) => set("showBackToTop", c)} />
                  <Switch label="Show big brand word" description="The oversized faded word at the very bottom." checked={f.showWordmark} onChange={(c) => set("showWordmark", c)} />
                  <Field label="Big brand word" hint="Leave empty to use the first word of the site name.">
                    <input className="a-input" value={f.wordmark} onChange={(e) => set("wordmark", e.target.value)} disabled={!f.showWordmark} />
                  </Field>
                </div>
              </Card>
            </div>

            <div className="min-w-0 space-y-6">
              <Card title="Link columns" description="Turn columns on or off and rename their headings.">
                <div className="space-y-5">
                  <div className="space-y-3">
                    <Switch
                      label="Collections column"
                      description="Lists your collections. Only shown while Collections is active in the header menu."
                      checked={f.showCollections}
                      onChange={(c) => set("showCollections", c)}
                    />
                    <Field label="Heading">
                      <input className="a-input" value={f.collectionsTitle} onChange={(e) => set("collectionsTitle", e.target.value)} disabled={!f.showCollections} />
                    </Field>
                  </div>
                  <div className="space-y-3 border-t border-line pt-5">
                    <Switch label="Pages column" description="The active links from Header menu (except Home)." checked={f.showExplore} onChange={(c) => set("showExplore", c)} />
                    <Field label="Heading">
                      <input className="a-input" value={f.exploreTitle} onChange={(e) => set("exploreTitle", e.target.value)} disabled={!f.showExplore} />
                    </Field>
                  </div>
                  <div className="space-y-3 border-t border-line pt-5">
                    <Switch
                      label="Contact column"
                      description="Address, hours, phone and email from About & contact."
                      checked={f.showContact}
                      onChange={(c) => set("showContact", c)}
                    />
                    <Field label="Heading">
                      <input className="a-input" value={f.contactTitle} onChange={(e) => set("contactTitle", e.target.value)} disabled={!f.showContact} />
                    </Field>
                  </div>
                </div>
              </Card>

              <Card title="Custom links column" description="Any extra links: a catalogue PDF, a privacy page, a dealer portal… An empty list hides the column.">
                <div className="space-y-4">
                  <Field label="Heading">
                    <input className="a-input" value={f.linksTitle} onChange={(e) => set("linksTitle", e.target.value)} />
                  </Field>
                  <Repeater
                    defaultValue={f.links}
                    onChange={(rows) => set("links", rows.map((r) => ({ label: r.label ?? "", href: r.href ?? "" })))}
                    fields={[
                      { key: "label", label: "Text", placeholder: "Download catalogue" },
                      { key: "href", label: "Link", placeholder: "/catalogue or https://…" },
                    ]}
                    addLabel="Add link"
                    max={12}
                  />
                </div>
              </Card>
            </div>
          </div>
        );
      }}
    </SettingsForm>
  );
}

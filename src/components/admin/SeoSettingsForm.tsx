"use client";

import type { SiteSettings } from "@/lib/settings-schema";
import MediaPicker from "./MediaPicker";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

export default function SeoSettingsForm({ initial }: { initial: Pick<SiteSettings, "seo"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => {
        const s = v.seo;
        const input = (key: keyof typeof s, label: string, hint?: string, placeholder?: string) => (
          <Field label={label} hint={hint}>
            <input className="a-input" value={s[key] as string} placeholder={placeholder} onChange={(e) => update("seo", key, e.target.value as never)} />
          </Field>
        );
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Site-wide defaults" description="Used whenever a page has no SEO of its own.">
              <div className="space-y-4">
                {input("defaultTitle", "Default title (home page)", `${s.defaultTitle.length} chars · aim for 50–60`)}
                {input("titleTemplate", "Title template", "%s is replaced with the page title, e.g. “%s | Brand”")}
                <Field label="Default meta description" hint={`${s.defaultDescription.length} chars · aim for 120–160`}>
                  <textarea className="a-input" rows={3} value={s.defaultDescription} onChange={(e) => update("seo", "defaultDescription", e.target.value)} />
                </Field>
                <Field label="Default keywords" hint="Comma separated. Added to every page's keywords.">
                  <textarea className="a-input" rows={2} value={s.keywords} onChange={(e) => update("seo", "keywords", e.target.value)} />
                </Field>
                <Field label="Default social share image" hint="1200 × 630 recommended.">
                  <MediaPicker kind="image" value={s.ogImage} onChange={(u) => update("seo", "ogImage", u)} aspect="aspect-[1200/630]" />
                </Field>
              </div>
            </Card>
            <div className="space-y-6">
              <Card title="Indexing">
                <label className="flex items-start justify-between gap-4 rounded-xl border border-line p-3.5">
                  <span>
                    <span className="block text-sm font-medium">Allow search engines to index the site</span>
                    <span className="text-xs text-muted">Turn off while the site is in development. Updates robots.txt and meta robots.</span>
                  </span>
                  <input type="checkbox" checked={s.allowIndexing} onChange={(e) => update("seo", "allowIndexing", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--primary)]" />
                </label>
              </Card>
              <Card title="Organisation & social">
                <div className="space-y-4">
                  {input("organizationName", "Organisation name", "Used in schema.org Organization and Product brand.")}
                  {input("twitterHandle", "X / Twitter handle", undefined, "@brand")}
                </div>
              </Card>
              <Card title="Verification & analytics">
                <div className="space-y-4">
                  {input("googleVerification", "Google Search Console verification code", "Only the content=\"…\" value.")}
                  {input("bingVerification", "Bing Webmaster verification code")}
                  {input("gaMeasurementId", "Google Analytics 4 measurement ID", undefined, "G-XXXXXXXXXX")}
                </div>
              </Card>
            </div>
          </div>
        );
      }}
    </SettingsForm>
  );
}

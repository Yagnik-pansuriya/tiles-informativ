"use client";

import type { ReactNode } from "react";
import type { SiteSettings } from "@/lib/settings-schema";
import Repeater from "./Repeater";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

type FooterKey = keyof SiteSettings["footer"];

function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line p-3.5">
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
        const toggle = (key: FooterKey & `show${string}`, label: string, description?: string) => (
          <Switch checked={f[key]} onChange={(on) => update("footer", key, on)} label={label} description={description} />
        );
        const text = (key: FooterKey, label: string, hint?: ReactNode, disabled?: boolean) => (
          <Field label={label} hint={hint}>
            <input className="a-input" value={f[key] as string} onChange={(e) => update("footer", key, e.target.value)} disabled={disabled} />
          </Field>
        );

        return (
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <Card title="Call to action" description="The large heading and round button at the top of the footer.">
                <div className="space-y-4">
                  {toggle("showCta", "Show call to action")}
                  {text("ctaEyebrow", "Small label", "Leave empty to hide.", !f.showCta)}
                  {text("ctaTitle", "Heading", "Wrap words in *stars* to highlight them.", !f.showCta)}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {text("ctaButtonLabel", "Button label", "Leave empty to hide the button.", !f.showCta)}
                    {text("ctaButtonHref", "Button link", "A page path like /contact, or a full URL.", !f.showCta)}
                  </div>
                </div>
              </Card>

              <Card title="Brand column" description="Logo, short description and social icons. The logo is set under Brand & theme.">
                <div className="space-y-4">
                  {toggle("showBrand", "Show brand column")}
                  <Field label="Description">
                    <textarea
                      className="a-input"
                      rows={3}
                      value={v.brand.footerText}
                      onChange={(e) => update("brand", "footerText", e.target.value)}
                      disabled={!f.showBrand}
                    />
                  </Field>
                  {toggle("showSocial", "Show social icons", "Links are set under About & contact → Social links.")}
                </div>
              </Card>

              <Card title="Contact column" description="Details come from About & contact → Contact details.">
                <div className="space-y-4">
                  {toggle("showContact", "Show contact column")}
                  {text("contactTitle", "Column title", undefined, !f.showContact)}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {toggle("showAddress", "Address")}
                    {toggle("showHours", "Opening hours")}
                    {toggle("showPhone", "Phone")}
                    {toggle("showEmail", "Email")}
                    {toggle("showWhatsapp", "WhatsApp")}
                  </div>
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card title="Link columns">
                <div className="space-y-4">
                  {toggle("showCollections", "Show collections column", "Only shown while Collections is active in the header menu.")}
                  {text("collectionsTitle", "Collections title", undefined, !f.showCollections)}
                  {toggle("showExplore", "Show explore column")}
                  {text("exploreTitle", "Explore title", undefined, !f.showExplore)}
                  <Field label="Explore links" hint={<>Leave empty to follow the header menu. Otherwise one link per line: <code>Label | /page</code> or <code>Label | https://…</code>.</>}>
                    <textarea
                      className="a-input font-mono text-xs"
                      rows={5}
                      value={f.exploreLinks}
                      onChange={(e) => update("footer", "exploreLinks", e.target.value)}
                      placeholder={"Products | /products\nCatalogue | /catalogue\nAbout | /about"}
                      disabled={!f.showExplore}
                    />
                  </Field>
                  <Field label="Extra columns" hint="Your own link columns, shown after Explore. One link per line: Label | /link.">
                    <Repeater
                      defaultValue={f.columns}
                      onChange={(rows) => update("footer", "columns", rows.map((r) => ({ title: r.title ?? "", links: r.links ?? "" })))}
                      fields={[
                        { key: "title", label: "Column title", placeholder: "Support" },
                        { key: "links", label: "Links", type: "textarea", placeholder: "Warranty | /warranty\nDealer enquiry | /contact" },
                      ]}
                      columns={1}
                      addLabel="Add column"
                      max={4}
                    />
                  </Field>
                </div>
              </Card>

              <Card title="Bottom bar">
                <div className="space-y-4">
                  {toggle("showBottomBar", "Show bottom bar")}
                  {text("copyright", "Copyright text", <>{"{year}"} and {"{siteName}"} are filled in automatically.</>, !f.showBottomBar)}
                  {toggle("showTagline", "Show tagline", "The tagline is set under Brand & theme.")}
                  {toggle("showBackToTop", "Show “back to top” button")}
                </div>
              </Card>

              <Card title="Big wordmark" description="The oversized faded name at the very bottom.">
                <div className="space-y-4">
                  {toggle("showWordmark", "Show wordmark")}
                  {text("wordmark", "Text", "Leave empty to use the first word of the site name.", !f.showWordmark)}
                </div>
              </Card>
            </div>
          </div>
        );
      }}
    </SettingsForm>
  );
}

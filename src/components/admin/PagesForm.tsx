"use client";

import type { SiteSettings } from "@/lib/settings-schema";
import MediaPicker from "./MediaPicker";
import Repeater from "./Repeater";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

export default function PagesForm({ initial }: { initial: Pick<SiteSettings, "about" | "contact" | "social"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => (
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="About page">
            <div className="space-y-4">
              <Field label="Title" hint="Wrap a word in *asterisks* to highlight it.">
                <input className="a-input" value={v.about.title} onChange={(e) => update("about", "title", e.target.value)} />
              </Field>
              <Field label="Intro">
                <textarea className="a-input" rows={2} value={v.about.intro} onChange={(e) => update("about", "intro", e.target.value)} />
              </Field>
              <Field label="Body" hint="Separate paragraphs with a blank line.">
                <textarea className="a-input" rows={7} value={v.about.body} onChange={(e) => update("about", "body", e.target.value)} />
              </Field>
              <Field label="Banner image">
                <MediaPicker kind="image" value={v.about.image} onChange={(u) => update("about", "image", u)} aspect="aspect-[21/9]" />
              </Field>
              <Field label="Values">
                <Repeater
                  defaultValue={v.about.values}
                  onChange={(rows) => update("about", "values", rows.map((r) => ({ title: r.title ?? "", description: r.description ?? "" })))}
                  fields={[
                    { key: "title", label: "Title" },
                    { key: "description", label: "Description", type: "textarea" },
                  ]}
                  addLabel="Add value"
                  max={6}
                />
              </Field>
            </div>
          </Card>
          <div className="space-y-6">
            <Card title="Contact details" description="Shown on the contact page, footer and in structured data.">
              <div className="grid gap-4 sm:grid-cols-2">
                {(
                  [
                    ["email", "Email"],
                    ["phone", "Phone"],
                    ["whatsapp", "WhatsApp number (with country code)"],
                    ["hours", "Opening hours"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} label={label}>
                    <input className="a-input" value={v.contact[key]} onChange={(e) => update("contact", key, e.target.value)} />
                  </Field>
                ))}
                <Field label="Address" className="sm:col-span-2">
                  <textarea className="a-input" rows={3} value={v.contact.address} onChange={(e) => update("contact", "address", e.target.value)} />
                </Field>
                <Field label="Google Maps embed URL" className="sm:col-span-2" hint="Google Maps → Share → Embed a map → copy the src=&quot;…&quot; URL.">
                  <input className="a-input" value={v.contact.mapEmbedUrl} onChange={(e) => update("contact", "mapEmbedUrl", e.target.value)} placeholder="https://www.google.com/maps/embed?pb=…" />
                </Field>
              </div>
            </Card>
            <Card title="Social links" description="Leave empty to hide an icon.">
              <div className="grid gap-4 sm:grid-cols-2">
                {(Object.keys(v.social) as (keyof SiteSettings["social"])[]).map((key) => (
                  <Field key={key} label={key === "x" ? "X (Twitter)" : key[0].toUpperCase() + key.slice(1)}>
                    <input className="a-input" value={v.social[key]} onChange={(e) => update("social", key, e.target.value)} placeholder="https://" />
                  </Field>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </SettingsForm>
  );
}

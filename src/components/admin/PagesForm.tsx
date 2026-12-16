"use client";

import type { SiteSettings } from "@/lib/settings-schema";
import GalleryPicker from "./GalleryPicker";
import ImageSizeControl from "./ImageSizeControl";
import MediaPicker from "./MediaPicker";
import Repeater from "./Repeater";
import SettingsForm from "./SettingsForm";
import { Card, Field } from "./ui";

export default function PagesForm({ initial }: { initial: Pick<SiteSettings, "about" | "contact" | "social"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => {
        const setSize = (key: keyof typeof v.about.imageSizes) => (layout: (typeof v.about.imageSizes)[typeof key]) =>
          update("about", "imageSizes", { ...v.about.imageSizes, [key]: layout });
        return (
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="About page">
            <div className="space-y-4">
              <Field label="Title">
                <input className="a-input" value={v.about.title} onChange={(e) => update("about", "title", e.target.value)} />
              </Field>
              <Field label="Intro">
                <textarea className="a-input" rows={2} value={v.about.intro} onChange={(e) => update("about", "intro", e.target.value)} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Button label" hint="Leave empty to hide the button.">
                  <input className="a-input" value={v.about.ctaLabel} onChange={(e) => update("about", "ctaLabel", e.target.value)} placeholder="Get a quote" />
                </Field>
                <Field label="Button link">
                  <input className="a-input" value={v.about.ctaHref} onChange={(e) => update("about", "ctaHref", e.target.value)} placeholder="/contact" />
                </Field>
              </div>
              <Field label="Brand statement" hint="Bold line next to the story. Leave empty to hide.">
                <textarea className="a-input" rows={2} value={v.about.statement} onChange={(e) => update("about", "statement", e.target.value)} />
              </Field>
              <Field label="Body" hint="Separate paragraphs with a blank line.">
                <textarea className="a-input" rows={7} value={v.about.body} onChange={(e) => update("about", "body", e.target.value)} />
              </Field>
              <Field label="Banner image">
                <MediaPicker kind="image" value={v.about.image} onChange={(u) => update("about", "image", u)} aspect="aspect-[21/9]" />
              </Field>
              <Field label="Banner image size" hint="Pick a device, then set the height and width. The preview shows how it looks on that screen.">
                <ImageSizeControl value={v.about.imageSizes.banner} onChange={setSize("banner")} images={v.about.image ? [v.about.image] : []} />
              </Field>
              <Field label="Vision / Mission / Production" hint="Blocks under the story. Rename, reorder or remove them; an empty list hides the section.">
                <Repeater
                  defaultValue={v.about.pillars}
                  onChange={(rows) => update("about", "pillars", rows.map((r) => ({ title: r.title ?? "", lead: r.lead ?? "", body: r.body ?? "" })))}
                  fields={[
                    { key: "title", label: "Title", placeholder: "Vision" },
                    { key: "lead", label: "Highlight line", type: "textarea" },
                    { key: "body", label: "Text", type: "textarea" },
                  ]}
                  columns={1}
                  addLabel="Add block"
                  max={6}
                />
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
              <Field label="Journey title" hint="Wrap a word in *stars* to highlight it.">
                <input className="a-input" value={v.about.journeyTitle} onChange={(e) => update("about", "journeyTitle", e.target.value)} />
              </Field>
              <Field label="Journey intro" hint="Optional line under the title.">
                <textarea className="a-input" rows={2} value={v.about.journeyIntro} onChange={(e) => update("about", "journeyIntro", e.target.value)} />
              </Field>
              <Field label="Journey milestones" hint="One entry per year, shown top to bottom (use the arrows to reorder). The timeline animates as visitors scroll. An empty list hides the section.">
                <Repeater
                  defaultValue={v.about.journey}
                  onChange={(rows) =>
                    update("about", "journey", rows.map((r) => ({ year: r.year ?? "", title: r.title ?? "", description: r.description ?? "", image: r.image ?? "" })))
                  }
                  fields={[
                    { key: "year", label: "Year", placeholder: "2017" },
                    { key: "title", label: "Title" },
                    { key: "description", label: "Description", type: "textarea", placeholder: "What happened this year…" },
                    { key: "image", label: "Icon / image (optional)", type: "image" },
                  ]}
                  addLabel="Add milestone"
                  max={30}
                />
              </Field>
              <Field label="Photo strip" hint="Factory / production photos shown under the story.">
                <GalleryPicker name="aboutGallery" defaultValue={v.about.gallery} onChange={(items) => update("about", "gallery", items)} />
              </Field>
              <Field label="Photo strip size" hint="Photo height and how many photos sit in one row on each device.">
                <ImageSizeControl mode="grid" value={v.about.imageSizes.gallery} onChange={setSize("gallery")} images={v.about.gallery} />
              </Field>
              <Field label="Countries served" hint="Comma separated. Leave empty to hide the global presence section.">
                <textarea
                  className="a-input"
                  rows={3}
                  defaultValue={v.about.countries.join(", ")}
                  onChange={(e) => update("about", "countries", e.target.value.split(",").map((c) => c.trim()).filter(Boolean))}
                />
              </Field>
              <Field label="Map image">
                <MediaPicker kind="image" value={v.about.mapImage} onChange={(u) => update("about", "mapImage", u)} aspect="aspect-[3/2]" />
              </Field>
              <Field label="Map image size">
                <ImageSizeControl value={v.about.imageSizes.map} onChange={setSize("map")} images={v.about.mapImage ? [v.about.mapImage] : []} columnShare={8 / 12} />
              </Field>
              <Field label="Certifications">
                <Repeater
                  defaultValue={v.about.certifications}
                  onChange={(rows) => update("about", "certifications", rows.map((r) => ({ title: r.title ?? "", description: r.description ?? "" })))}
                  fields={[
                    { key: "title", label: "Title" },
                    { key: "description", label: "Description", type: "textarea" },
                  ]}
                  addLabel="Add certification"
                  max={8}
                />
              </Field>
              <Field label="Certificates image">
                <MediaPicker kind="image" value={v.about.certificatesImage} onChange={(u) => update("about", "certificatesImage", u)} aspect="aspect-[16/10]" />
              </Field>
              <Field label="Certificates image size">
                <ImageSizeControl value={v.about.imageSizes.certificates} onChange={setSize("certificates")} images={v.about.certificatesImage ? [v.about.certificatesImage] : []} columnShare={7 / 12} />
              </Field>
              <Field label="Certificates gallery title">
                <input className="a-input" value={v.about.certificatesTitle} onChange={(e) => update("about", "certificatesTitle", e.target.value)} />
              </Field>
              <Field label="Certificate scans" hint="Each certificate as its own image. Visitors can click to view it full size.">
                <GalleryPicker name="aboutCertificates" defaultValue={v.about.certificateGallery} onChange={(items) => update("about", "certificateGallery", items)} />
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
                <Field label="Google Maps link or embed code" className="sm:col-span-2" hint="Paste the Google Maps link, or Share → Embed a map → copy the HTML. Short maps.app.goo.gl links can't be embedded, so the address is shown instead.">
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
        );
      }}
    </SettingsForm>
  );
}

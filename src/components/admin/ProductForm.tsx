"use client";

import Link from "next/link";
import { useState } from "react";
import { saveProductAction } from "@/app/admin/_actions/products";
import ActionForm, { SubmitButton } from "./ActionForm";
import GalleryPicker from "./GalleryPicker";
import MediaPicker from "./MediaPicker";
import NameSlugFields from "./NameSlugFields";
import Repeater from "./Repeater";
import SeoPanel from "./SeoPanel";
import { Card, Field, Input, Textarea, Toggle } from "./ui";

export type ProductFormValue = {
  id?: string;
  name: string;
  slug: string;
  code: string | null;
  tagline: string;
  shortDescription: string;
  description: string;
  categoryId: string | null;
  coverImage: string | null;
  gallery: string[];
  modelUrl: string | null;
  modelScale: number;
  features: { title: string; description: string }[];
  specs: { label: string; value: string }[];
  finishes: { name: string; hex: string }[];
  highlights: { title: string; body: string; image?: string }[];
  isFeatured: boolean;
  isPublished: boolean;
  order: number;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  ogImage: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
};

const SECTIONS = [
  ["basics", "Basics"],
  ["media", "Media & 3D"],
  ["story", "Scroll story"],
  ["details", "Features & specs"],
  ["seo", "SEO"],
] as const;

export default function ProductForm({ product, categories, siteUrl }: { product: ProductFormValue; categories: { id: string; name: string }[]; siteUrl: string }) {
  const [name, setName] = useState(product.name);
  const [short, setShort] = useState(product.shortDescription);

  return (
    <ActionForm action={saveProductAction} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      {({ errors }) => (
        <>
          {product.id && <input type="hidden" name="id" value={product.id} />}
          <div className="min-w-0 space-y-6">
            <nav className="no-scrollbar sticky top-14 z-20 -mx-1 flex gap-1 overflow-x-auto bg-bg/90 px-1 py-2 backdrop-blur lg:top-0">
              {SECTIONS.map(([id, label]) => (
                <a key={id} href={`#${id}`} className="a-btn !border-transparent !py-1.5 text-xs">
                  {label}
                </a>
              ))}
            </nav>

            <Card title="Basics" description="What visitors see first on the product page.">
              <div id="basics" className="scroll-mt-32 space-y-4 lg:scroll-mt-20">
                <NameSlugFields defaultName={product.name} defaultSlug={product.slug} prefix="/products/" errors={errors} onNameChange={setName} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Model code / SKU">
                    <Input name="code" defaultValue={product.code ?? ""} placeholder="AQ-WB-101" />
                  </Field>
                  <Field label="Tagline" hint="A short, memorable line shown under the name.">
                    <Input name="tagline" defaultValue={product.tagline} maxLength={160} />
                  </Field>
                </div>
                <Field label="Short description" hint="1–2 sentences. Used on cards and as the SEO description fallback.">
                  <Textarea name="shortDescription" rows={2} value={short} onChange={(e) => setShort(e.target.value)} maxLength={400} />
                </Field>
                <Field label="Full description" hint="Separate paragraphs with a blank line.">
                  <Textarea name="description" rows={7} defaultValue={product.description} />
                </Field>
              </div>
            </Card>

            <Card title="Media & 3D model" description="Cover image, gallery and the GLB model used in the 3D viewer and scroll story.">
              <div id="media" className="scroll-mt-32 grid gap-6 lg:scroll-mt-20 lg:grid-cols-2">
                <Field label="Cover image">
                  <MediaPicker name="coverImage" kind="image" defaultValue={product.coverImage} aspect="aspect-square" />
                </Field>
                <div className="space-y-4">
                  <Field label="3D model (.glb)" hint="Upload a binary glTF. It is auto-centred and scaled to fit.">
                    <MediaPicker name="modelUrl" kind="model" defaultValue={product.modelUrl} aspect="aspect-square" />
                  </Field>
                  <Field label="Model display scale" hint="1 = fit the stage. Increase for large items like bathtubs.">
                    <Input name="modelScale" type="number" step="0.05" min="0.2" max="3" defaultValue={product.modelScale} />
                  </Field>
                </div>
                <div className="lg:col-span-2">
                  <label className="a-label">Gallery</label>
                  <GalleryPicker name="gallery" defaultValue={product.gallery} />
                </div>
              </div>
            </Card>

            <Card title="Scroll story" description="Each step appears as the visitor scrolls, while the 3D model turns to a new angle.">
              <div id="story" className="scroll-mt-32 lg:scroll-mt-20">
                <Repeater
                  name="highlights"
                  defaultValue={product.highlights.map((h) => ({ title: h.title, body: h.body, image: h.image ?? "" }))}
                  fields={[
                    { key: "title", label: "Heading" },
                    { key: "body", label: "Text", type: "textarea" },
                    { key: "image", label: "Image (optional)", type: "image" },
                  ]}
                  addLabel="Add story step"
                  max={8}
                  columns={1}
                />
              </div>
            </Card>

            <Card title="Features, specifications & finishes">
              <div id="details" className="scroll-mt-32 space-y-8 lg:scroll-mt-20">
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Features</h3>
                  <Repeater
                    name="features"
                    defaultValue={product.features}
                    fields={[
                      { key: "title", label: "Title" },
                      { key: "description", label: "Description", type: "textarea" },
                    ]}
                    addLabel="Add feature"
                  />
                </div>
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Specifications</h3>
                  <Repeater
                    name="specs"
                    defaultValue={product.specs}
                    fields={[
                      { key: "label", label: "Label", placeholder: "Dimensions" },
                      { key: "value", label: "Value", placeholder: "600 × 400 × 140 mm" },
                    ]}
                    addLabel="Add specification"
                  />
                </div>
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Finishes</h3>
                  <Repeater
                    name="finishes"
                    defaultValue={product.finishes}
                    fields={[
                      { key: "name", label: "Finish name", placeholder: "Matte Black" },
                      { key: "hex", label: "Swatch colour", type: "color" },
                    ]}
                    addLabel="Add finish"
                  />
                </div>
              </div>
            </Card>

            <Card title="Search engine optimisation" description="Leave fields empty to use smart fallbacks from the product content.">
              <div id="seo" className="scroll-mt-32 lg:scroll-mt-20">
                <SeoPanel
                  defaults={product}
                  fallbackTitle={name || "Product name"}
                  fallbackDescription={short || "Short description"}
                  path={`/products/${product.slug || "…"}`}
                  siteUrl={siteUrl}
                  errors={errors}
                />
              </div>
            </Card>
            <div className="sticky bottom-3 z-20 flex justify-end xl:hidden">
              <SubmitButton className="a-btn a-btn-primary !px-6 !py-2.5 shadow-2xl">{product.id ? "Save changes" : "Create product"}</SubmitButton>
            </div>
          </div>

          <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
            <Card title="Publish">
              <div className="space-y-3">
                <Toggle name="isPublished" label="Published" description="Visible on the website" defaultChecked={product.isPublished} />
                <Toggle name="isFeatured" label="Featured" description="Shown in the home 3D showcase" defaultChecked={product.isFeatured} />
                <Field label="Collection">
                  <select name="categoryId" defaultValue={product.categoryId ?? ""} className="a-input">
                    <option value="">— None —</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Sort order" hint="Lower numbers appear first.">
                  <Input name="order" type="number" min="0" defaultValue={product.order} />
                </Field>
                <SubmitButton className="a-btn a-btn-primary w-full !py-2.5">{product.id ? "Save changes" : "Create product"}</SubmitButton>
                {product.id && product.isPublished && (
                  <Link href={`/products/${product.slug}`} target="_blank" className="a-btn w-full">
                    View on site ↗
                  </Link>
                )}
              </div>
            </Card>
          </aside>
        </>
      )}
    </ActionForm>
  );
}

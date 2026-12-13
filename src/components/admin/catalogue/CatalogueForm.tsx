"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useMemo, useState } from "react";
import { createCatalogueAction, saveCatalogueAction } from "@/app/admin/_actions/catalogue";
import ActionForm, { SubmitButton } from "../ActionForm";
import MediaPicker from "../MediaPicker";
import NameSlugFields from "../NameSlugFields";
import { Card, Field, Input, Textarea, Toggle } from "../ui";
import type { EditorProduct } from "./PageEditor";

export type CatalogueFormValue = {
  id?: string;
  title: string;
  slug: string;
  description: string;
  fileName: string;
  isActive: boolean;
  order: number;
  qrSize: number;
  showLabels: boolean;
  extraProducts: string[];
  extraPosition: string;
  productMode: string;
  showQr: boolean;
  showOpenButton: boolean;
  coverImage: string | null;
  hasSource: boolean;
};

const MODES = [
  { value: "ACTIVE", label: "All active products", hint: "Every published product, grouped by collection. New products are added automatically." },
  { value: "ALL", label: "All products (incl. inactive)", hint: "Also includes unpublished products." },
  { value: "SELECTED", label: "Selected products only", hint: "Pick products and their order yourself." },
] as const;

export function NewCatalogueForm() {
  return (
    <ActionForm action={createCatalogueAction} className="max-w-2xl">
      {({ errors }) => (
        <Card title="Catalogue">
          <div className="space-y-4">
            <NameSlugFields defaultName="" defaultSlug="" prefix="/catalogue/" errors={errors} nameLabel="Title" />
            <Field label="Description" hint="Shown on the website's catalogue page.">
              <Textarea name="description" rows={3} />
            </Field>
            <Field label="Download file name" hint="e.g. Senisto Catalogue 2026-27.pdf">
              <Input name="fileName" placeholder="Catalogue 2026-27.pdf" />
            </Field>
            <fieldset>
              <legend className="a-label">Build it from</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex cursor-pointer gap-3 rounded-xl border border-line p-3.5 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="source" value="products" defaultChecked className="mt-1 accent-[var(--primary)]" />
                  <span>
                    <span className="block text-sm font-medium">My products</span>
                    <span className="mt-0.5 block text-xs text-muted">Generated automatically from the products on this site. No upload needed.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer gap-3 rounded-xl border border-line p-3.5 has-[:checked]:border-primary has-[:checked]:bg-primary/5">
                  <input type="radio" name="source" value="pdf" className="mt-1 accent-[var(--primary)]" />
                  <span>
                    <span className="block text-sm font-medium">A PDF I upload</span>
                    <span className="mt-0.5 block text-xs text-muted">Your designed catalogue; place QR codes on its pages.</span>
                  </span>
                </label>
              </div>
            </fieldset>
            <div className="flex justify-end">
              <SubmitButton>Create catalogue →</SubmitButton>
            </div>
          </div>
        </Card>
      )}
    </ActionForm>
  );
}

export default function CatalogueForm({ catalogue, products }: { catalogue: CatalogueFormValue; products: EditorProduct[] }) {
  const [extra, setExtra] = useState<string[]>(catalogue.extraProducts);
  const [mode, setMode] = useState(catalogue.productMode);
  const activeCount = products.filter((p) => p.isPublished).length;
  return (
    <ActionForm action={saveCatalogueAction} className="space-y-6">
      {({ errors }) => (
        <>
          <input type="hidden" name="id" value={catalogue.id} />
          <input type="hidden" name="extraProducts" value={JSON.stringify(extra)} />
          <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
            <Card title="Details">
              <div className="space-y-4">
                <NameSlugFields defaultName={catalogue.title} defaultSlug={catalogue.slug} prefix="/catalogue/" errors={errors} nameLabel="Title" />
                <Field label="Description">
                  <Textarea name="description" rows={3} defaultValue={catalogue.description} />
                </Field>
                <Field label="Download file name">
                  <Input name="fileName" defaultValue={catalogue.fileName} />
                </Field>
                <Field label="Cover image" hint={catalogue.hasSource ? "Shown on the website's catalogue page." : "Used on the PDF's front page and on the website."}>
                  <MediaPicker name="coverImage" kind="image" defaultValue={catalogue.coverImage} aspect="aspect-[3/4] max-w-[11rem]" />
                </Field>
              </div>
            </Card>
            <Card title="Visibility & QR style">
              <div className="space-y-3">
                <Toggle name="isActive" label="Active" description="Downloadable on the website" defaultChecked={catalogue.isActive} />
                <Toggle name="showQr" label="QR code on each product" description="Scan to open the product page" defaultChecked={catalogue.showQr} />
                <Toggle name="showOpenButton" label="“View product” button" description="Clickable button that opens the product page" defaultChecked={catalogue.showOpenButton} />
                {catalogue.hasSource ? (
                  <>
                    <Toggle name="showLabels" label="Name under each placed QR" description="For QR codes placed on the uploaded PDF" defaultChecked={catalogue.showLabels} />
                    <Field label="Default placed-QR size (% of page width)" hint="Each QR can override this in the page editor.">
                      <Input name="qrSize" type="number" min="3" max="30" step="0.5" defaultValue={Math.round(catalogue.qrSize * 1000) / 10} />
                    </Field>
                  </>
                ) : (
                  <>
                    <input type="hidden" name="showLabels" value={catalogue.showLabels ? "on" : ""} />
                    <input type="hidden" name="qrSize" value={catalogue.qrSize * 100} />
                  </>
                )}
                <Field label="Sort order">
                  <Input name="order" type="number" min="0" defaultValue={catalogue.order} />
                </Field>
              </div>
            </Card>
          </div>

          <Card
            title={catalogue.hasSource ? "Product pages added to the PDF" : "Products in this catalogue"}
            description={
              catalogue.hasSource
                ? "Generated pages (4 products per page) with photo, specs, QR code and button, added to your uploaded PDF. Use “Selected” for new arrivals."
                : "The PDF is generated from your products: cover page, products grouped by collection (4 per page), and a contact page."
            }
          >
            <input type="hidden" name="productMode" value={mode} />
            <div className="mb-5 grid gap-2 md:grid-cols-3">
              {MODES.map((m) => (
                <label
                  key={m.value}
                  className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 ${mode === m.value ? "border-primary bg-primary/5" : "border-line"}`}
                >
                  <input type="radio" checked={mode === m.value} onChange={() => setMode(m.value)} className="mt-1 accent-[var(--primary)]" />
                  <span>
                    <span className="block text-sm font-medium">
                      {m.label}
                      <span className="ml-1 text-xs font-normal text-muted">
                        ({m.value === "ACTIVE" ? activeCount : m.value === "ALL" ? products.length : extra.length})
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-muted">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {mode === "SELECTED" && <ExtraProducts products={products} value={extra} onChange={setExtra} />}
            {catalogue.hasSource && (
              <div className="mt-4 max-w-xs">
                <Field label="Where to insert the pages">
                  <select name="extraPosition" className="a-input" defaultValue={catalogue.extraPosition}>
                    <option value="BEFORE_LAST">Before the last page (back cover)</option>
                    <option value="END">At the very end</option>
                  </select>
                </Field>
              </div>
            )}
          </Card>

          <div className="sticky bottom-4 z-20 flex justify-end">
            <SubmitButton className="a-btn a-btn-primary !px-6 !py-2.5 shadow-2xl">Save catalogue</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

function ExtraProducts({ products, value, onChange }: { products: EditorProduct[]; value: string[]; onChange: (v: string[]) => void }) {
  const [query, setQuery] = useState("");
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products.filter((p) => !value.includes(p.id) && `${p.name} ${p.code ?? ""} ${p.category ?? ""}`.toLowerCase().includes(q)).slice(0, 12);
  }, [products, query, value]);

  const move = (i: number, d: number) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div>
        <label className="a-label">Add products</label>
        <input className="a-input" placeholder="Search products…" value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && (
          <ul className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-line">
            {matches.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-fg/5"
                  onClick={() => onChange([...value, p.id])}
                >
                  <span className="truncate">
                    {p.name}
                    {p.code && <span className="text-muted"> · {p.code}</span>}
                  </span>
                  <span className="shrink-0 text-xs text-primary">{p.isPublished ? "+ Add" : "+ Add (inactive)"}</span>
                </button>
              </li>
            ))}
            {!matches.length && <li className="px-3 py-2 text-xs text-muted">No more matching products.</li>}
          </ul>
        )}
      </div>
      <div>
        <p className="a-label">
          In the catalogue ({value.length}) · {Math.ceil(value.length / 4)} page{Math.ceil(value.length / 4) === 1 ? "" : "s"}
        </p>
        {value.length ? (
          <ol className="space-y-1.5">
            {value.map((id, i) => {
              const p = byId.get(id);
              return (
                <li key={id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm">
                  <span className="w-5 text-xs text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{p?.name ?? "Deleted product"}</span>
                  {p && !p.isPublished && <span className="text-[10px] text-amber-700">inactive</span>}
                  <button type="button" className="a-btn !p-1" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" className="a-btn !p-1" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button type="button" className="a-btn !p-1" onClick={() => onChange(value.filter((x) => x !== id))} aria-label="Remove">
                    <X className="h-3 w-3" />
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-xs text-muted">No extra products. Search on the left to add.</p>
        )}
      </div>
    </div>
  );
}

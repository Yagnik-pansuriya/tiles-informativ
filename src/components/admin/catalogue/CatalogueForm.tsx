"use client";

import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useMemo, useState } from "react";
import { createCatalogueAction, saveCatalogueAction } from "@/app/admin/_actions/catalogue";
import ActionForm, { SubmitButton } from "../ActionForm";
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
};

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
            <div className="flex justify-end">
              <SubmitButton>Create &amp; upload PDF →</SubmitButton>
            </div>
          </div>
        </Card>
      )}
    </ActionForm>
  );
}

export default function CatalogueForm({ catalogue, products }: { catalogue: CatalogueFormValue; products: EditorProduct[] }) {
  const [extra, setExtra] = useState<string[]>(catalogue.extraProducts);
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
              </div>
            </Card>
            <Card title="Visibility & QR style">
              <div className="space-y-3">
                <Toggle name="isActive" label="Active" description="Downloadable on the website" defaultChecked={catalogue.isActive} />
                <Toggle name="showLabels" label="Name under each QR" description="Prints the product name below the code" defaultChecked={catalogue.showLabels} />
                <Field label="Default QR size (% of page width)" hint="Each QR can override this in the page editor.">
                  <Input name="qrSize" type="number" min="3" max="30" step="0.5" defaultValue={Math.round(catalogue.qrSize * 1000) / 10} />
                </Field>
                <Field label="Sort order">
                  <Input name="order" type="number" min="0" defaultValue={catalogue.order} />
                </Field>
              </div>
            </Card>
          </div>

          <Card
            title="New arrivals pages"
            description="Products added later, without editing the PDF. Each gets a generated page block (4 per page) with photo, specs, QR code and link."
          >
            <ExtraProducts products={products} value={extra} onChange={setExtra} />
            <div className="mt-4 max-w-xs">
              <Field label="Where to insert the pages">
                <select name="extraPosition" className="a-input" defaultValue={catalogue.extraPosition}>
                  <option value="BEFORE_LAST">Before the last page (back cover)</option>
                  <option value="END">At the very end</option>
                </select>
              </Field>
            </div>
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
                  <span className="text-xs text-primary">+ Add</span>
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

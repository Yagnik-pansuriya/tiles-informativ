"use client";

import { useState } from "react";
import { saveCategoryAction } from "@/app/admin/_actions/categories";
import ActionForm, { SubmitButton } from "./ActionForm";
import MediaPicker from "./MediaPicker";
import NameSlugFields from "./NameSlugFields";
import SeoPanel from "./SeoPanel";
import { Card, Field, Input, Textarea, Toggle } from "./ui";

export type CategoryFormValue = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  order: number;
  isActive: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
};

export default function CategoryForm({ category, siteUrl }: { category: CategoryFormValue; siteUrl: string }) {
  const [name, setName] = useState(category.name);
  const [desc, setDesc] = useState(category.description);
  return (
    <ActionForm action={saveCategoryAction} className="grid gap-6 xl:grid-cols-[1fr_300px]">
      {({ errors }) => (
        <>
          {category.id && <input type="hidden" name="id" value={category.id} />}
          <div className="min-w-0 space-y-6">
            <Card title="Collection">
              <div className="space-y-4">
                <NameSlugFields defaultName={category.name} defaultSlug={category.slug} prefix="/collections/" errors={errors} onNameChange={setName} />
                <Field label="Description">
                  <Textarea name="description" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
                </Field>
                <Field label="Cover image">
                  <MediaPicker name="image" kind="image" defaultValue={category.image} aspect="aspect-[4/5] max-w-xs" />
                </Field>
              </div>
            </Card>
            <Card title="Search engine optimisation">
              <SeoPanel
                defaults={category}
                fallbackTitle={name || "Collection"}
                fallbackDescription={desc || "Collection description"}
                path={`/collections/${category.slug || "…"}`}
                siteUrl={siteUrl}
                showCanonical={false}
              />
            </Card>
            <div className="sticky bottom-3 z-20 flex justify-end xl:hidden">
              <SubmitButton className="a-btn a-btn-primary !px-6 !py-2.5 shadow-2xl">{category.id ? "Save changes" : "Create collection"}</SubmitButton>
            </div>
          </div>
          <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
            <Card title="Visibility">
              <div className="space-y-3">
                <Toggle name="isActive" label="Active" description="Shown in menus and on the site" defaultChecked={category.isActive} />
                <Field label="Sort order">
                  <Input name="order" type="number" min="0" defaultValue={category.order} />
                </Field>
                <SubmitButton className="a-btn a-btn-primary w-full !py-2.5">{category.id ? "Save changes" : "Create collection"}</SubmitButton>
              </div>
            </Card>
          </aside>
        </>
      )}
    </ActionForm>
  );
}

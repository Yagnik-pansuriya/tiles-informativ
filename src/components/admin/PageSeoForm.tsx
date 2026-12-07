"use client";

import { savePageSeoAction } from "@/app/admin/_actions/settings";
import ActionForm, { SubmitButton } from "./ActionForm";
import SeoPanel from "./SeoPanel";

export default function PageSeoForm({
  path,
  label,
  value,
  fallbackTitle,
  fallbackDescription,
  siteUrl,
}: {
  path: string;
  label: string;
  value: { title: string | null; description: string | null; keywords: string | null; ogImage: string | null; noIndex: boolean } | null;
  fallbackTitle: string;
  fallbackDescription: string;
  siteUrl: string;
}) {
  return (
    <details className="a-card group">
      <summary className="flex cursor-pointer list-none items-center justify-between p-4">
        <span>
          <span className="font-medium">{label}</span> <span className="text-xs text-muted">{path}</span>
        </span>
        <span className="text-xs text-muted">{value?.title || value?.description ? "Customised" : "Using defaults"} ▾</span>
      </summary>
      <ActionForm action={savePageSeoAction} className="border-t border-line p-4">
        {() => (
          <>
            <input type="hidden" name="path" value={path} />
            <SeoPanel
              defaults={{ seoTitle: value?.title, seoDescription: value?.description, seoKeywords: value?.keywords, ogImage: value?.ogImage, noIndex: value?.noIndex }}
              fallbackTitle={fallbackTitle}
              fallbackDescription={fallbackDescription}
              path={path}
              siteUrl={siteUrl}
              showCanonical={false}
            />
            <div className="mt-4 flex justify-end">
              <SubmitButton>Save {label} SEO</SubmitButton>
            </div>
          </>
        )}
      </ActionForm>
    </details>
  );
}

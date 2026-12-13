"use client";

import { saveCatalogueDomainsAction } from "@/app/admin/_actions/catalogue";
import ActionForm, { SubmitButton } from "../ActionForm";
import { Field, Input, Textarea } from "../ui";

export default function DomainSettingsForm({ domains, pageTitle, pageIntro, mainDomain }: { domains: string[]; pageTitle: string; pageIntro: string; mainDomain: string }) {
  return (
    <ActionForm action={saveCatalogueDomainsAction} className="space-y-4">
      {() => (
        <>
          <Field
            label="Your domains (one per line)"
            hint={`A catalogue downloaded from one of these domains links to that same domain. Anything else falls back to ${mainDomain}.`}
          >
            <Textarea name="domains" rows={3} defaultValue={domains.join("\n")} placeholder={"sellozasanitaryware.com\nsenistosanitaryware.com"} />
          </Field>
          <Field label="Website page title">
            <Input name="pageTitle" defaultValue={pageTitle} />
          </Field>
          <Field label="Website page intro">
            <Textarea name="pageIntro" rows={2} defaultValue={pageIntro} />
          </Field>
          <SubmitButton>Save settings</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

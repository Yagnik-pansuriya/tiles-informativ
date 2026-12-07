"use client";

import { useState, type ReactNode } from "react";
import { saveSettingsAction } from "@/app/admin/_actions/settings";
import type { SettingsKey, SiteSettings } from "@/lib/settings-schema";
import ActionForm, { SubmitButton } from "./ActionForm";

type Groups = Partial<SiteSettings>;
export type Update = <G extends SettingsKey, K extends keyof SiteSettings[G]>(group: G, key: K, value: SiteSettings[G][K]) => void;

// Holds one or more settings groups in state and saves them together as JSON.
export default function SettingsForm<T extends Groups>({ initial, children }: { initial: T; children: (value: T, update: Update) => ReactNode }) {
  const [value, setValue] = useState<T>(initial);
  const update: Update = (group, key, v) =>
    setValue((prev) => ({ ...prev, [group]: { ...(prev[group] as object), [key]: v } }));

  return (
    <ActionForm action={saveSettingsAction} className="space-y-6">
      {() => (
        <>
          <input type="hidden" name="payload" value={JSON.stringify(value)} />
          {children(value, update)}
          <div className="sticky bottom-4 z-20 flex justify-end">
            <SubmitButton className="a-btn a-btn-primary !px-6 !py-2.5 shadow-2xl">Save changes</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

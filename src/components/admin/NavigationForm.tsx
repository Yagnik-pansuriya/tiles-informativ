"use client";

import clsx from "clsx";
import { NAV_ITEM_META, type SiteSettings } from "@/lib/settings-schema";
import SettingsForm from "./SettingsForm";
import { Badge, Card, Field } from "./ui";

export default function NavigationForm({ initial }: { initial: Pick<SiteSettings, "nav"> }) {
  return (
    <SettingsForm initial={initial}>
      {(v, update) => {
        const nav = v.nav;
        const setItems = (items: typeof nav.items) => update("nav", "items", items);
        const move = (i: number, d: number) => {
          const next = [...nav.items];
          const j = i + d;
          if (j < 0 || j >= next.length) return;
          [next[i], next[j]] = [next[j], next[i]];
          setItems(next);
        };
        const activeCount = nav.items.filter((i) => i.enabled).length;

        return (
          <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
            <Card
              title="Menu links"
              description={`${activeCount} of ${nav.items.length} links active. Inactive links are hidden from the header and the footer “Explore” list.`}
            >
              <ol className="space-y-2">
                {nav.items.map((item, i) => (
                  <li
                    key={item.id}
                    className={clsx("flex flex-wrap items-center gap-3 rounded-xl border border-line p-3 sm:flex-nowrap", !item.enabled && "bg-fg/[0.02]")}
                  >
                    <span className="w-5 text-center text-xs text-muted">{i + 1}</span>
                    <div className={clsx("min-w-0 flex-1", !item.enabled && "opacity-60")}>
                      <input
                        className="a-input !py-1.5"
                        value={item.label}
                        maxLength={40}
                        onChange={(e) => setItems(nav.items.map((x) => (x.id === item.id ? { ...x, label: e.target.value } : x)))}
                        aria-label={`Label for ${NAV_ITEM_META[item.id].label}`}
                      />
                      <p className="mt-1 text-xs text-muted">{NAV_ITEM_META[item.id].href}</p>
                    </div>
                    {item.enabled ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}
                    <button type="button" className="a-btn !px-2 !py-1" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                      ↑
                    </button>
                    <button type="button" className="a-btn !px-2 !py-1" onClick={() => move(i, 1)} disabled={i === nav.items.length - 1} aria-label="Move down">
                      ↓
                    </button>
                    <label className="relative inline-flex shrink-0 cursor-pointer" title={item.enabled ? "Make inactive" : "Make active"}>
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={(e) => setItems(nav.items.map((x) => (x.id === item.id ? { ...x, enabled: e.target.checked } : x)))}
                        className="peer sr-only"
                        aria-label={`Show ${item.label} in the menu`}
                      />
                      <span className="h-5 w-9 rounded-full bg-fg/15 transition peer-checked:bg-primary" />
                      <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" />
                    </label>
                  </li>
                ))}
              </ol>
            </Card>

            <Card title="Header button" description="The highlighted button on the right of the header.">
              <div className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line p-3.5">
                  <span className="text-sm font-medium">Show button</span>
                  <span className="relative inline-flex shrink-0">
                    <input
                      type="checkbox"
                      checked={nav.showCta}
                      onChange={(e) => update("nav", "showCta", e.target.checked)}
                      className="peer sr-only"
                    />
                    <span className="h-5 w-9 rounded-full bg-fg/15 transition peer-checked:bg-primary" />
                    <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" />
                  </span>
                </label>
                <Field label="Button label">
                  <input className="a-input" value={nav.ctaLabel} onChange={(e) => update("nav", "ctaLabel", e.target.value)} disabled={!nav.showCta} />
                </Field>
                <Field label="Button link" hint="A page path like /contact, or a full URL.">
                  <input className="a-input" value={nav.ctaHref} onChange={(e) => update("nav", "ctaHref", e.target.value)} disabled={!nav.showCta} />
                </Field>
              </div>
            </Card>
          </div>
        );
      }}
    </SettingsForm>
  );
}

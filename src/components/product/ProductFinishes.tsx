"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Finish } from "@/lib/types";
import type { FinishChoice, ModelPalette } from "@/components/three/useModelFinish";

// Scope the selection to this product. The story and the dialog load separate
// model instances, but both publish the same palette from the GLB.
function useFinishState() {
  const [palette, setPalette] = useState<ModelPalette>();
  const [selected, setSelected] = useState<string>();
  const [open, setOpen] = useState(false);
  const current = palette?.colors.find(c => c.name === selected) ?? palette?.colors[palette.defaultColor];
  return { palette, setPalette, current, selected, setSelected, open, setOpen };
}

const FinishContext = createContext<ReturnType<typeof useFinishState> | null>(null);

export function ProductFinishes({ children }: { children: ReactNode }) {
  const state = useFinishState();
  return <FinishContext.Provider value={state}>{children}</FinishContext.Provider>;
}

export function useProductFinishes() {
  const state = useContext(FinishContext);
  if (!state) throw new Error("ProductFinishes is missing");
  return state;
}

function Swatch({ finish }: { finish: FinishChoice }) {
  const { hex, hex2 } = finish;
  return (
    <span
      aria-hidden
      className="block size-6 shrink-0 rounded-full border border-fg/15 shadow-inner group-aria-pressed:ring-2 group-aria-pressed:ring-primary group-aria-pressed:ring-offset-2 group-aria-pressed:ring-offset-bg"
      style={{ background: hex2 ? `linear-gradient(135deg, ${hex} 50%, ${hex2} 50%)` : hex }}
    />
  );
}

export function AvailableFinishes({ finishes, enable3d }: { finishes: Finish[]; enable3d: boolean }) {
  const { palette, current, setSelected, setOpen } = useProductFinishes();
  const interactive = enable3d && (palette?.colors.length ?? finishes.length) > 1;
  const choices = interactive && palette ? palette.colors : finishes;
  if (!choices.length) return null;

  return (
    <div className="mt-10" data-reveal style={{ "--d": "360ms" } as React.CSSProperties}>
      <p className="text-xs uppercase tracking-widest text-muted">{interactive ? "Preview colours in 3D" : "Available finishes"}</p>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
        {choices.map((finish) => (
          <li key={finish.name}>
            {interactive ? (
              <button
                type="button"
                aria-label={`View ${finish.name} in 3D`}
                aria-pressed={current?.name === finish.name}
                className="group flex min-h-11 items-center gap-2 rounded-full text-sm transition-colors hover:text-primary focus-visible:outline-primary aria-pressed:font-semibold"
                onClick={() => {
                  setSelected(finish.name);
                  setOpen(true);
                }}
              >
                <Swatch finish={finish} />
                {finish.name}
              </button>
            ) : (
              <span className="flex items-center gap-2 text-sm"><Swatch finish={finish} />{finish.name}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FinishSelect({ story = false }: { story?: boolean }) {
  const { palette, current, setSelected } = useProductFinishes();
  if (!palette || palette.colors.length < 2 || !current) return null;

  return (
    <label className="flex items-center gap-2 text-sm">
      {story ? <Swatch finish={current} /> : <span className="text-muted sm:max-md:hidden">Colour</span>}
      <select
        aria-label={story ? "Colour in product highlights" : "Model finish"}
        className="h-10 max-w-52 rounded-full border border-line bg-surface px-3 text-fg"
        value={current.name}
        onChange={e => setSelected(e.target.value)}
      >
        {palette.colors.map(c => <option key={c.name}>{c.name}</option>)}
      </select>
    </label>
  );
}

export function FinishPicker() {
  const { palette, current, setSelected } = useProductFinishes();
  if (!palette || palette.colors.length < 2) return null;

  return (
    <div className="flex flex-col items-center justify-center gap-1 sm:flex-row sm:gap-2 md:gap-4">
      <FinishSelect />
      <div role="group" aria-label="Model colours" className="flex max-w-full flex-wrap justify-center [@media(max-height:500px)_and_(max-width:639px)]:hidden">
        {palette.colors.map(c => (
          <button
            type="button"
            key={c.name}
            aria-label={c.name}
            title={c.name}
            aria-pressed={current?.name === c.name}
            onClick={() => setSelected(c.name)}
            className="group grid size-10 place-items-center sm:max-lg:size-8 rounded-full focus-visible:outline-primary [&>span]:transition-transform hover:[&>span]:scale-110"
          >
            <Swatch finish={c} />
          </button>
        ))}
      </div>
    </div>
  );
}

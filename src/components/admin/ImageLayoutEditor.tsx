"use client";

import clsx from "clsx";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT_IMAGE_SLOTS,
  DEVICE_META,
  DEVICES,
  IMAGE_POSITIONS,
  IMAGE_RATIOS,
  viewCss,
  type AboutImageSlot,
  type Device,
  type ImageLayout,
  type ImageView,
} from "@/lib/image-layout";

// Size / crop controls for one About page image, per device, with side-by-side device previews.
export default function ImageLayoutEditor({
  slot,
  value,
  onChange,
  images,
}: {
  slot: AboutImageSlot;
  value: ImageLayout;
  onChange: (layout: ImageLayout) => void;
  images: string[];
}) {
  const [open, setOpen] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const { kind, desktopSpan, defaults } = ABOUT_IMAGE_SLOTS[slot];
  const view = value[device];
  const set = (patch: Partial<ImageView>) => onChange({ ...value, [device]: { ...view, ...patch } });

  return (
    <div className="mt-3 rounded-xl border border-line">
      <button type="button" className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>Size &amp; preview (laptop, tablet, mobile)</span>
        <span className="text-muted">{open ? "Hide ▴" : "Edit ▾"}</span>
      </button>
      {open && (
        <div className="space-y-4 border-t border-line p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {DEVICES.map((d) => (
                <button
                  key={d}
                  type="button"
                  className={clsx("rounded-md px-3 py-1 text-xs", d === device ? "bg-primary text-white" : "text-fg/70 hover:bg-fg/5")}
                  onClick={() => setDevice(d)}
                >
                  {DEVICE_META[d].label}
                </button>
              ))}
            </div>
            <button type="button" className="a-btn !px-2.5 !py-1 text-xs" onClick={() => onChange({ desktop: view, tablet: view, mobile: view })}>
              Use for all devices
            </button>
            <button type="button" className="a-btn !px-2.5 !py-1 text-xs" onClick={() => onChange(defaults)}>
              Reset
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {kind === "icon" ? (
              <NumberField label="Icon size (px)" value={view.height || 80} min={24} max={240} onChange={(n) => set({ height: n })} />
            ) : (
              <>
                <div>
                  <label className="a-label">Height</label>
                  <select
                    className="a-input"
                    value={view.height ? "px" : view.ratio}
                    onChange={(e) => (e.target.value === "px" ? set({ height: 400 }) : set({ ratio: e.target.value, height: 0 }))}
                  >
                    {IMAGE_RATIOS.map((r) => (
                      <option key={r} value={r}>
                        Ratio {r.replace("/", " : ")}
                      </option>
                    ))}
                    <option value="px">Fixed height (px)</option>
                  </select>
                </div>
                {view.height > 0 && <NumberField label="Height (px)" value={view.height} min={40} max={1600} onChange={(n) => set({ height: n })} />}
                <div>
                  <label className="a-label">Width: {view.width}%</label>
                  <input type="range" className="w-full accent-[var(--primary)]" min={20} max={100} step={5} value={view.width} onChange={(e) => set({ width: Number(e.target.value) })} />
                </div>
                {kind === "grid" && (
                  <div>
                    <label className="a-label">Images per row</label>
                    <select className="a-input" value={view.columns} onChange={(e) => set({ columns: Number(e.target.value) })}>
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}
            <div>
              <label className="a-label">Image view</label>
              <select className="a-input" value={view.fit} onChange={(e) => set({ fit: e.target.value as ImageView["fit"] })}>
                <option value="cover">Fill the box (crops edges)</option>
                <option value="contain">Show whole image (no crop)</option>
              </select>
            </div>
            {view.fit === "cover" && kind !== "icon" && (
              <div>
                <label className="a-label">Keep in view</label>
                <select className="a-input" value={view.position} onChange={(e) => set({ position: e.target.value as ImageView["position"] })}>
                  {IMAGE_POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {p[0].toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid items-start gap-3 sm:grid-cols-[5fr_3fr_2fr]">
            {DEVICES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDevice(d)}
                className={clsx("rounded-lg border p-1.5 text-left transition", d === device ? "border-primary ring-2 ring-primary/20" : "border-line hover:border-fg/30")}
              >
                <span className="mb-1.5 block text-[0.7rem] font-medium text-muted">
                  {DEVICE_META[d].label} · {DEVICE_META[d].width}px
                </span>
                <ScaledFrame width={DEVICE_META[d].width}>
                  <Preview device={d} view={value[d]} kind={kind} span={d === "desktop" ? desktopSpan : 1} images={images} />
                </ScaledFrame>
              </button>
            ))}
          </div>
          {kind !== "icon" && <p className="text-xs text-muted">Previews are drawn to scale. Mobile is under 768px wide, tablet 768–1023px, laptop / desktop 1024px and up.</p>}
        </div>
      )}
    </div>
  );
}

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div>
      <label className="a-label">{label}</label>
      <input
        type="number"
        className="a-input"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(Math.min(max, Math.max(min, Math.round(Number(e.target.value) || min))))}
      />
    </div>
  );
}

// Renders children at a real device width and scales them down to fit the column.
function ScaledFrame({ width, children }: { width: number; children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ scale: 0.25, height: 0 });

  useLayoutEffect(() => {
    const measure = () => {
      if (!outer.current || !inner.current) return;
      const scale = outer.current.clientWidth / width;
      setSize({ scale, height: inner.current.offsetHeight * scale });
    };
    const ro = new ResizeObserver(measure);
    if (outer.current) ro.observe(outer.current);
    if (inner.current) ro.observe(inner.current);
    measure();
    return () => ro.disconnect();
  }, [width]);

  return (
    <div ref={outer} className="relative overflow-hidden rounded-md bg-[#0b0c0e]" style={{ height: size.height }}>
      <div ref={inner} className="absolute left-0 top-0 origin-top-left" style={{ width, transform: `scale(${size.scale})` }}>
        {children}
      </div>
    </div>
  );
}

function Preview({ device, view, kind, span, images }: { device: Device; view: ImageView; kind: "single" | "grid" | "icon"; span: number; images: string[] }) {
  const css = viewCss(view, kind);
  // Same side padding as .container-x: clamp(1rem, 4vw, 3.5rem).
  const pad = Math.min(56, Math.max(16, DEVICE_META[device].width * 0.04));
  const gap = device === "mobile" ? 12 : 16;
  const box = { aspectRatio: css.ar, height: css.h, position: "relative" as const };
  const img = (src: string | undefined, i: number) =>
    src ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img key={i} src={src} alt="" className="absolute inset-0 h-full w-full" style={{ objectFit: css.fit, objectPosition: css.pos }} />
    ) : (
      <span key={i} className="absolute inset-0 grid place-items-center text-2xl text-white/30">No image</span>
    );

  let body: ReactNode;
  if (kind === "icon") {
    body = (
      <div className="flex items-start gap-5 rounded-2xl border border-white/10 bg-white/[0.04] p-8" style={{ width: Math.min(560, DEVICE_META[device].width - pad * 2) }}>
        <span className="relative shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c0e] p-2" style={{ width: css.w, height: css.w }}>
          <span className="relative block h-full w-full">{img(images[0], 0)}</span>
        </span>
        <span className="flex-1 space-y-3 pt-2">
          <span className="block h-6 w-2/3 rounded bg-white/25" />
          <span className="block h-4 w-full rounded bg-white/10" />
          <span className="block h-4 w-5/6 rounded bg-white/10" />
        </span>
      </div>
    );
  } else if (kind === "grid") {
    const count = Math.max(view.columns, Math.min(view.columns * 2, images.length || view.columns));
    body = (
      <div className="mx-auto grid" style={{ width: css.w, gap, gridTemplateColumns: `repeat(${view.columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-xl bg-white/[0.06]" style={box}>
            {img(images.length ? images[i % images.length] : undefined, i)}
          </div>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="mx-auto overflow-hidden rounded-2xl bg-white/[0.06]" style={{ ...box, width: css.w }}>
        {img(images[0], 0)}
      </div>
    );
  }

  return (
    <div style={{ padding: `${pad}px` }}>
      <div style={{ width: `${span * 100}%` }}>{body}</div>
    </div>
  );
}

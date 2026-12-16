"use client";

import clsx from "clsx";
import { Laptop, Smartphone, Tablet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DEVICE_META, DEVICES, IMAGE_ALIGNS, IMAGE_FITS, IMAGE_POSITIONS, type Device, type ImageLayout } from "@/lib/settings-schema";

const ICONS = { mobile: Smartphone, tablet: Tablet, desktop: Laptop } as const;
// Side padding of .container-x at each preview width: clamp(1rem, 4vw, 3.5rem).
const pad = (w: number) => Math.min(56, Math.max(16, w * 0.04));

// Per-device image size editor with a scaled live preview of the page width on that device.
// mode "single": height + width %; mode "grid": height + images per row.
export default function ImageSizeControl({
  value,
  onChange,
  images,
  mode = "single",
  columnShare = 1,
}: {
  value: ImageLayout;
  onChange: (v: ImageLayout) => void;
  images: string[];
  mode?: "single" | "grid";
  // Share of the page width the image gets on laptops (e.g. 8/12 when it sits next to text).
  columnShare?: number;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [frameW, setFrameW] = useState(320);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setFrameW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Unscaled height of the simulated page (offsetHeight ignores the CSS scale).
  const page = useRef<HTMLDivElement>(null);
  const [pageH, setPageH] = useState(0);
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPageH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const d = value[device];
  const setDev = (patch: Partial<ImageLayout[Device]>) => onChange({ ...value, [device]: { ...d, ...patch } });
  const copyToAll = () => onChange({ ...value, mobile: { ...d }, tablet: { ...d }, desktop: { ...d } });

  // Simulated page: device width, minus container padding, times the column share on laptops.
  const pageW = DEVICE_META[device].width;
  const contentW = (Math.min(pageW, 1440) - pad(pageW) * 2) * (device === "desktop" ? columnShare : 1);
  const scale = Math.min(1, frameW / pageW);
  const fit = value.fit;
  const imgStyle = { objectFit: fit, objectPosition: value.position } as const;
  const height = d.height > 0 ? d.height : undefined;
  const shown = mode === "grid" ? images.slice(0, d.cols * 2) : images.slice(0, 1);

  return (
    <div className="rounded-xl border border-line p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-line p-0.5" role="tablist">
          {DEVICES.map((k) => {
            const Icon = ICONS[k];
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={device === k}
                onClick={() => setDevice(k)}
                className={clsx("flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs transition", device === k ? "bg-primary text-bg" : "text-muted hover:text-fg")}
              >
                <Icon className="h-3.5 w-3.5" /> {DEVICE_META[k].label}
              </button>
            );
          })}
        </div>
        <button type="button" className="a-btn !px-2 !py-1 text-xs" onClick={copyToAll} title="Use these sizes on every device">
          Apply to all devices
        </button>
      </div>

      {/* Preview */}
      <div ref={box} className="mt-3 overflow-hidden rounded-lg border border-line bg-fg/[0.04]">
        <div className="flex items-center justify-between border-b border-line px-2.5 py-1 text-[0.65rem] text-muted">
          <span>
            {DEVICE_META[device].label} preview · {pageW}px wide
          </span>
          <span>{Math.round(scale * 100)}%</span>
        </div>
        {/* The page is drawn at real device width, then scaled down to fit; the outer box takes the scaled height. */}
        <div style={{ height: pageH * scale, overflow: "hidden" }}>
          <div ref={page} style={{ width: pageW, padding: pad(pageW), transform: `scale(${scale})`, transformOrigin: "top left" }}>
            <div style={{ width: contentW }}>
              {!images.length ? (
                <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-line text-2xl text-muted">Choose an image to preview it</div>
              ) : mode === "grid" ? (
                <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${d.cols}, minmax(0, 1fr))` }}>
                  {shown.map((src, i) => (
                    <div key={i} className="overflow-hidden rounded-lg bg-fg/10" style={{ height }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="block h-full w-full" style={imgStyle} />
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className="overflow-hidden rounded-lg bg-white/90"
                  style={{ height, width: `${d.width}%`, marginLeft: value.align === "left" ? 0 : "auto", marginRight: value.align === "right" ? 0 : "auto" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shown[0]} alt="" className="block h-full w-full" style={imgStyle} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Controls for the selected device */}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="a-label">
            Height on {DEVICE_META[device].label.toLowerCase()} {d.height > 0 ? `· ${d.height}px` : "· automatic"}
          </span>
          <div className="flex items-center gap-2">
            <input type="range" min={0} max={1000} step={10} value={d.height} onChange={(e) => setDev({ height: Number(e.target.value) })} className="w-full accent-[var(--primary)]" />
            <input
              type="number"
              min={0}
              max={1600}
              className="a-input !w-20 !py-1"
              value={d.height}
              onChange={(e) => setDev({ height: Math.max(0, Math.min(1600, Number(e.target.value) || 0)) })}
            />
          </div>
          <span className="mt-1 block text-[0.7rem] text-muted">0 = automatic (keeps the image&apos;s own proportions).</span>
        </label>
        {mode === "grid" ? (
          <label className="block">
            <span className="a-label">Images per row · {d.cols}</span>
            <input type="range" min={1} max={6} value={d.cols} onChange={(e) => setDev({ cols: Number(e.target.value) })} className="w-full accent-[var(--primary)]" />
          </label>
        ) : (
          <label className="block">
            <span className="a-label">Width · {d.width}%</span>
            <input type="range" min={20} max={100} step={5} value={d.width} onChange={(e) => setDev({ width: Number(e.target.value) })} className="w-full accent-[var(--primary)]" />
          </label>
        )}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="a-label">Fit</span>
          <select className="a-input" value={value.fit} onChange={(e) => onChange({ ...value, fit: e.target.value as ImageLayout["fit"] })}>
            {IMAGE_FITS.map((f) => (
              <option key={f} value={f}>
                {f === "cover" ? "Fill (crop edges)" : "Fit whole image"}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="a-label">Focus / position</span>
          <select className="a-input" value={value.position} onChange={(e) => onChange({ ...value, position: e.target.value as ImageLayout["position"] })}>
            {IMAGE_POSITIONS.map((p) => (
              <option key={p} value={p}>
                {p[0].toUpperCase() + p.slice(1)}
              </option>
            ))}
          </select>
        </label>
        {mode === "single" && (
          <label className="block">
            <span className="a-label">Align</span>
            <select className="a-input" value={value.align} onChange={(e) => onChange({ ...value, align: e.target.value as ImageLayout["align"] })}>
              {IMAGE_ALIGNS.map((a) => (
                <option key={a} value={a}>
                  {a[0].toUpperCase() + a.slice(1)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";
import type { ModelInfo, ViewName, ViewerApi } from "@/components/three/ProductViewer";

const ProductViewer = dynamic(() => import("@/components/three/ProductViewer"), {
  ssr: false,
});

const VIEW_BUTTONS: { id: ViewName; label: string }[] = [
  { id: "iso", label: "3/4" },
  { id: "front", label: "Front" },
  { id: "side", label: "Side" },
  { id: "back", label: "Back" },
  { id: "top", label: "Top" },
];

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d={d} />
  </svg>
);

const ICONS = {
  cube: "M12 2 3 7v10l9 5 9-5V7l-9-5Z M3 7l9 5 9-5 M12 12v10",
  rotate: "M21 12a9 9 0 1 1-2.64-6.36 M21 3v6h-6",
  lid: "M4 20h16 M6 20v-5a6 6 0 0 1 12 0v5 M7 9 17 4",
  plus: "M12 5v14 M5 12h14",
  minus: "M5 12h14",
  reset: "M3 12a9 9 0 1 0 3-6.7 M3 3v6h6",
  close: "M6 6l12 12 M18 6 6 18",
};

// "View in 3D" button that opens a fullscreen interactive viewer (canvas only created on demand).
export default function Viewer3DButton({ url, scale, name, accent }: { url: string; scale: number; name: string; accent: string }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<ViewName | null>("iso");
  const [lidOpen, setLidOpen] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [info, setInfo] = useState<ModelInfo>();
  const [finish, setFinish] = useState<number>();
  const choices = info?.colors ?? [];
  const api = useRef<ViewerApi>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const show = () => {
    setView("iso");
    setLidOpen(false);
    setAutoRotate(true);
    setInfo(undefined);
    setFinish(undefined);
    setOpen(true);
  };
  const goTo = (v: ViewName) => {
    setAutoRotate(false);
    setView(v);
    api.current?.setView(v);
  };
  const reset = () => {
    setLidOpen(false);
    goTo("iso");
  };
  const onInteract = useCallback(() => {
    setView(null);
    setAutoRotate(false);
  }, []);

  const tool = "flex h-11 items-center justify-center gap-1 whitespace-nowrap rounded-full border px-2 text-sm transition-colors md:gap-2 md:px-4";
  const off = "border-line bg-surface/70 text-fg hover:border-fg/40";
  const on = "border-primary bg-primary text-bg";

  return (
    <>
      <button type="button" onClick={show} className="btn-ghost">
        <Icon d={ICONS.cube} />
        View in 3D
      </button>
      {/* Keep the viewer outside the product introduction's animated stacking context. */}
      {open && createPortal(
        <div className="fixed inset-0 z-[70] flex flex-col bg-bg/95 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label={`${name} 3D viewer`}>
          {/* Header */}
          <div className="relative z-10 flex items-start justify-between gap-4 p-4 pt-[max(1rem,env(safe-area-inset-top))] md:p-8">
            <div className="min-w-0">
              <p className="text-eyebrow text-primary">3D viewer</p>
              <p className="font-display mt-1 truncate text-2xl md:text-3xl">{name}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className={clsx(tool, off, "w-11 !px-0 md:w-auto md:!px-5")} aria-label="Close 3D viewer" autoFocus>
              <Icon d={ICONS.close} />
              <span className="hidden md:inline">Close</span>
            </button>
          </div>

          {/* Canvas */}
          <div className="relative min-h-0 flex-1">
            {!info && <p role="status" className="absolute inset-0 grid place-items-center text-sm text-muted">Loading 3D model…</p>}
            <ProductViewer
              url={url}
              scale={scale}
              accent={accent}
              lidOpen={lidOpen}
              autoRotate={autoRotate}
              apiRef={api}
              onReady={setInfo}
              finish={finish === undefined ? undefined : choices[finish]}
              onInteract={onInteract}
            />
          </div>

          {/* Controls */}
          <fieldset disabled={!info} className="relative z-10 min-w-0 space-y-3 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 disabled:opacity-50 md:px-8 md:pb-8">
            {choices.length > 1 && (
              <label className="mx-auto flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm">
                <span className="text-muted">Finish</span>
                <select
                  aria-label="Model finish"
                  className="h-10 max-w-48 bg-surface text-fg"
                  value={finish ?? info?.defaultColor}
                  onChange={(event) => setFinish(Number(event.target.value))}
                >
                  {choices.map((color, i) => <option key={color.name} value={i}>{color.name}</option>)}
                </select>
              </label>
            )}
            <p className="text-center text-xs text-muted">
              <span className="md:hidden">Drag to rotate · Pinch to zoom</span>
              <span className="hidden md:inline">Drag to rotate · Scroll to zoom</span>
            </p>
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 md:flex-row md:justify-center md:gap-3">
              {/* Views */}
              <div className="flex w-full justify-between gap-1 rounded-full border border-line bg-surface/70 p-1 md:w-auto" role="group" aria-label="Camera view">
                {VIEW_BUTTONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => goTo(b.id)}
                    aria-pressed={view === b.id}
                    className={clsx("h-9 flex-1 rounded-full px-3 text-sm transition-colors md:flex-none md:px-4", view === b.id ? "bg-fg text-bg" : "text-fg/80 hover:text-fg")}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
              {/* Actions */}
              <div className="flex w-full items-center justify-center gap-2 md:w-auto">
                {info?.hasLid && (
                  <button type="button" onClick={() => setLidOpen((o) => !o)} aria-pressed={lidOpen} className={clsx(tool, "flex-1 md:flex-none", lidOpen ? on : off)}>
                    <Icon d={ICONS.lid} />
                    {lidOpen ? "Close lid" : "Open lid"}
                  </button>
                )}
                <button type="button" onClick={() => setAutoRotate((r) => !r)} aria-pressed={autoRotate} className={clsx(tool, "flex-1 md:flex-none", autoRotate ? on : off)}>
                  <Icon d={ICONS.rotate} />
                  Rotate
                </button>
                <button type="button" onClick={() => api.current?.zoom(0.75)} className={clsx(tool, off, "w-11 !px-0")} aria-label="Zoom in">
                  <Icon d={ICONS.plus} />
                </button>
                <button type="button" onClick={() => api.current?.zoom(1.33)} className={clsx(tool, off, "w-11 !px-0")} aria-label="Zoom out">
                  <Icon d={ICONS.minus} />
                </button>
                <button type="button" onClick={reset} className={clsx(tool, off, "w-11 !px-0")} aria-label="Reset view">
                  <Icon d={ICONS.reset} />
                </button>
              </div>
            </div>
          </fieldset>
        </div>,
        document.body,
      )}
    </>
  );
}

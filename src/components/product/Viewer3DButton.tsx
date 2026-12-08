"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { Box, Move3d, X } from "lucide-react";

const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-muted">Loading 3D…</div>,
});

// "View in 3D" button that opens a fullscreen interactive viewer (canvas only created on demand).
export default function Viewer3DButton({ url, scale, name, accent }: { url: string; scale: number; name: string; accent: string }) {
  const [open, setOpen] = useState(false);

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

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost">
        View in 3D
        <span className="btn-icon">
          <Box size={16} />
        </span>
      </button>
      {open && (
        <div className="studio fixed inset-0 z-[70]" style={{ animation: "page-in .6s var(--ease-out-expo)" }} role="dialog" aria-modal="true" aria-label={`${name} 3D viewer`}>
          <ModelViewer url={url} scale={scale} interactive autoRotate accent={accent} />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-5 md:p-8">
            <div>
              <p className="tag">3D viewer</p>
              <p className="font-display mt-3 text-2xl md:text-4xl">{name}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost pointer-events-auto min-h-11!" autoFocus>
              <X size={16} /> Close
            </button>
          </div>
          <p className="glass pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs text-fg/70">
            <Move3d size={14} className="text-primary" /> Drag to rotate · Scroll or pinch to zoom
          </p>
        </div>
      )}
    </>
  );
}

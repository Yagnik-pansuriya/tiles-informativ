"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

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
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z M3 7l9 5 9-5 M12 12v10" />
        </svg>
        View in 3D
      </button>
      {open && (
        <div className="fixed inset-0 z-[70] bg-bg/95 backdrop-blur-xl" role="dialog" aria-modal="true" aria-label={`${name} 3D viewer`}>
          <ModelViewer url={url} scale={scale} interactive autoRotate accent={accent} />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-5 md:p-8">
            <div>
              <p className="text-eyebrow text-primary">3D viewer</p>
              <p className="font-display mt-1 text-3xl">{name}</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="btn-ghost pointer-events-auto" autoFocus>
              Close ✕
            </button>
          </div>
          <p className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-xs text-muted">Drag to rotate · Scroll or pinch to zoom</p>
        </div>
      )}
    </>
  );
}

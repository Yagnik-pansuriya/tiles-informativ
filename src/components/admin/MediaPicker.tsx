"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import MediaLibrary, { MediaThumb, type MediaKind } from "./MediaLibrary";

const ModelViewer = dynamic(() => import("@/components/three/ModelViewer"), { ssr: false });

const kindOf = (url: string): MediaKind => (/\.glb$/i.test(url) ? "model" : /\.(mp4|webm)$/i.test(url) ? "video" : "image");

// Single media field stored in a hidden input. Shows a preview (3D preview for .glb).
export default function MediaPicker({
  name,
  kind,
  defaultValue,
  value: controlled,
  onChange,
  aspect = "aspect-video",
  error,
}: {
  name?: string;
  kind?: MediaKind;
  defaultValue?: string | null;
  value?: string;
  onChange?: (url: string) => void;
  aspect?: string;
  error?: string;
}) {
  const [inner, setInner] = useState(defaultValue ?? "");
  const value = controlled ?? inner;
  const set = (v: string) => {
    setInner(v);
    onChange?.(v);
  };
  const [open, setOpen] = useState(false);
  const [show3d, setShow3d] = useState(false);
  const k = value ? kindOf(value) : kind;

  return (
    <div>
      {name && <input type="hidden" name={name} value={value} />}
      <div className={`relative overflow-hidden rounded-xl border ${error ? "border-red-500/60" : "border-line"} bg-fg/[0.03] ${aspect}`}>
        {value ? (
          k === "model" && show3d ? (
            <ModelViewer url={value} interactive autoRotate />
          ) : (
            <MediaThumb item={{ url: value, kind: k ?? "image" }} />
          )
        ) : (
          <button type="button" onClick={() => setOpen(true)} className="grid h-full w-full place-items-center text-sm text-muted hover:text-fg">
            + Choose {kind ?? "file"}
          </button>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="a-btn" onClick={() => setOpen(true)}>
          {value ? "Replace" : "Choose"}
        </button>
        {value && k === "model" && (
          <button type="button" className="a-btn" onClick={() => setShow3d((s) => !s)}>
            {show3d ? "Hide 3D" : "Preview 3D"}
          </button>
        )}
        {value && (
          <button type="button" className="a-btn a-btn-danger" onClick={() => set("")}>
            Remove
          </button>
        )}
        <input
          className="a-input !w-auto min-w-0 flex-1 !py-1.5 text-xs text-muted"
          value={value}
          onChange={(e) => set(e.target.value)}
          placeholder="or paste a URL / path"
          aria-label="Media URL"
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}
      {open && (
        <MediaLibrary
          kind={kind}
          onClose={() => setOpen(false)}
          onSelect={(urls) => {
            set(urls[0] ?? "");
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { toast } from "sonner";
import { listMediaAction, type MediaItem } from "@/app/admin/_actions/media";
import { ACCEPT, uploadFiles } from "./upload";

export type MediaKind = "image" | "video" | "model";

export default function MediaLibrary({
  kind,
  multiple = false,
  onSelect,
  onClose,
}: {
  kind?: MediaKind;
  multiple?: boolean;
  onSelect: (urls: string[]) => void;
  onClose: () => void;
}) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(() => listMediaAction(kind).then(setItems), [kind]);
  useEffect(() => {
    load();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [load, onClose]);

  const upload = async (files: File[]) => {
    if (!files.length) return;
    setProgress(0);
    try {
      const uploaded = await uploadFiles(files, setProgress);
      toast.success(`${uploaded.length} file${uploaded.length > 1 ? "s" : ""} uploaded`);
      await load();
      const urls = uploaded.filter((u) => !kind || u.kind === kind).map((u) => u.url);
      setSelected((s) => (multiple ? [...s, ...urls] : urls.slice(0, 1)));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  const toggle = (url: string) =>
    setSelected((s) => (multiple ? (s.includes(url) ? s.filter((u) => u !== url) : [...s, url]) : [url]));

  const visible = (items ?? []).filter((i) => !query || i.fileName.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-3" onClick={onClose}>
      <div
        className="a-card flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden !rounded-b-none sm:h-auto sm:max-h-[90vh] sm:!rounded-b-2xl"
        onClick={(e) => e.stopPropagation()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          upload([...e.dataTransfer.files]);
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Media library"
      >
        <header className="flex flex-wrap items-center gap-2 border-b border-line p-3 sm:gap-3 sm:p-4">
          <h2 className="mr-auto font-semibold">Media library {kind && <span className="text-muted">· {kind}s</span>}</h2>
          <input className="a-input order-last !w-full sm:order-none sm:!w-48" placeholder="Search…" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button type="button" className="a-btn" onClick={() => input.current?.click()}>
            Upload
          </button>
          <input
            ref={input}
            type="file"
            hidden
            multiple
            accept={kind ? ACCEPT[kind] : Object.values(ACCEPT).join(",")}
            onChange={(e) => {
              upload([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
          <button type="button" className="a-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        {progress !== null && (
          <div className="h-1 bg-fg/10">
            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}

        <div className={clsx("relative flex-1 overflow-y-auto p-3 sm:p-4", drag && "bg-primary/5")}>
          {drag && (
            <div className="pointer-events-none absolute inset-3 z-10 grid place-items-center rounded-xl border-2 border-dashed border-primary text-primary">
              Drop files to upload
            </div>
          )}
          {items === null ? (
            <p className="py-16 text-center text-sm text-muted">Loading…</p>
          ) : visible.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted">
              <p>No files yet.</p>
              <p className="mt-1">Drag & drop files here or click Upload.</p>
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
              {visible.map((item) => {
                const n = selected.indexOf(item.url);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => toggle(item.url)}
                      onDoubleClick={() => onSelect([item.url])}
                      className={clsx(
                        "group relative block aspect-square w-full overflow-hidden rounded-lg border bg-fg/5 text-left",
                        n >= 0 ? "border-primary ring-2 ring-primary/40" : "border-line hover:border-fg/30",
                      )}
                      title={item.fileName}
                    >
                      <MediaThumb item={item} />
                      {n >= 0 && (
                        <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-white">
                          {multiple ? n + 1 : "✓"}
                        </span>
                      )}
                      <span className="absolute inset-x-0 bottom-0 truncate bg-black/60 px-2 py-1 text-[0.65rem] text-white">{item.fileName}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-line p-3 sm:p-4">
          <p className="min-w-0 text-xs text-muted">{selected.length ? `${selected.length} selected` : <span className="hidden sm:inline">Tip: drag files anywhere on this window</span>}</p>
          <div className="flex shrink-0 gap-2">
            <button type="button" className="a-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="a-btn a-btn-primary" disabled={!selected.length} onClick={() => onSelect(selected)}>
              Use {multiple && selected.length > 1 ? `${selected.length} files` : "selected"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

export function MediaThumb({ item }: { item: { url: string; kind: string; fileName?: string } }) {
  if (item.kind === "image")
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.url} alt="" loading="lazy" className="h-full w-full object-cover" />;
  if (item.kind === "video") return <video src={item.url} muted preload="metadata" className="h-full w-full object-cover" />;
  return (
    <span className="grid h-full w-full place-items-center text-muted">
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
        <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z M3 7l9 5 9-5 M12 12v10" />
      </svg>
      <span className="absolute top-2 text-[0.6rem] uppercase tracking-widest">GLB</span>
    </span>
  );
}

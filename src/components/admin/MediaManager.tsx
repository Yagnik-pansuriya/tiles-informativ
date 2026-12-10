"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { toast } from "sonner";
import { deleteMediaAction, updateMediaAltAction, type MediaItem } from "@/app/admin/_actions/media";
import { MediaThumb } from "./MediaLibrary";
import { uploadFiles } from "./upload";

const fmt = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export default function MediaManager({ items }: { items: MediaItem[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<string>("");
  const [progress, setProgress] = useState<number | null>(null);
  const [drag, setDrag] = useState(false);
  const [selected, setSelected] = useState<MediaItem | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const upload = async (files: File[]) => {
    if (!files.length) return;
    setProgress(0);
    try {
      const done = await uploadFiles(files, setProgress);
      toast.success(`${done.length} file${done.length > 1 ? "s" : ""} uploaded`);
      router.refresh();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setProgress(null);
    }
  };

  const visible = items.filter((i) => !filter || i.kind === filter);

  return (
    <div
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
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {["", "image", "video", "model"].map((k) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={clsx("a-btn !py-1.5", filter === k && "!border-primary text-primary")}>
            {k ? `${k[0].toUpperCase()}${k.slice(1)}s` : "All"} ({k ? items.filter((i) => i.kind === k).length : items.length})
          </button>
        ))}
        <button type="button" className="a-btn a-btn-primary w-full sm:ml-auto sm:w-auto" onClick={() => input.current?.click()}>
          Upload files
        </button>
        <input ref={input} type="file" multiple hidden accept="image/*,video/mp4,video/webm,.glb" onChange={(e) => { upload([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </div>

      {progress !== null && (
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-fg/10">
          <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <div className={clsx("rounded-2xl border-2 border-dashed p-2 transition sm:p-4", drag ? "border-primary bg-primary/5" : "border-transparent")}>
        {visible.length === 0 ? (
          <p className="py-20 text-center text-sm text-muted">Drop images, videos (MP4/WebM) or 3D models (GLB) here to upload.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
            {visible.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => setSelected(item)} className="relative block aspect-square w-full overflow-hidden rounded-xl border border-line bg-fg/5 hover:border-fg/30">
                  <MediaThumb item={item} />
                </button>
                <p className="mt-1 truncate text-xs" title={item.fileName}>
                  {item.fileName}
                </p>
                <p className="text-[0.65rem] text-muted">
                  {item.kind} · {fmt(item.size)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center sm:p-4" onClick={() => setSelected(null)}>
          <div className="a-card max-h-[92dvh] w-full max-w-lg overflow-y-auto !rounded-b-none p-4 sm:max-h-[90vh] sm:!rounded-b-2xl sm:p-5" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
              {selected.kind === "video" ? <video src={selected.url} controls className="h-full w-full object-contain" /> : <MediaThumb item={selected} />}
            </div>
            <p className="mt-4 break-all text-sm font-medium">{selected.fileName}</p>
            <div className="mt-2 flex gap-2">
              <input readOnly value={selected.url} className="a-input min-w-0 font-mono text-xs" onFocus={(e) => e.target.select()} />
              <button type="button" className="a-btn" onClick={() => { navigator.clipboard.writeText(selected.url); toast.success("URL copied"); }}>
                Copy
              </button>
            </div>
            <form
              className="mt-3 flex gap-2"
              action={(fd) => start(async () => { await updateMediaAltAction(fd); toast.success("Alt text saved"); router.refresh(); })}
            >
              <input type="hidden" name="id" value={selected.id} />
              <input name="alt" defaultValue={selected.alt} placeholder="Alt text (describe the image for accessibility & SEO)" className="a-input min-w-0" />
              <button className="a-btn" disabled={pending}>Save</button>
            </form>
            <div className="mt-5 flex justify-between">
              <form
                action={(fd) => {
                  if (!window.confirm("Delete this file? Pages still using it will show a broken image.")) return;
                  start(async () => {
                    await deleteMediaAction(fd);
                    toast.success("File deleted");
                    setSelected(null);
                    router.refresh();
                  });
                }}
              >
                <input type="hidden" name="id" value={selected.id} />
                <button className="a-btn a-btn-danger" disabled={pending}>Delete</button>
              </form>
              <button type="button" className="a-btn" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { FileUp, ImageIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { setCatalogueCoverAction } from "@/app/admin/_actions/catalogue";
import { uploadFiles } from "../upload";
import { renderCover } from "./pdfjs";

function uploadPdf(catalogueId: string, file: File, onProgress: (pct: number) => void) {
  return new Promise<{ pageCount: number; hotspotsOutside: number }>((resolve, reject) => {
    const form = new FormData();
    form.append("catalogueId", catalogueId);
    form.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/catalogue/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(body);
        else reject(new Error(body.error || "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.send(form);
  });
}

export default function SourceUpload({
  catalogueId,
  hasSource,
  pageCount,
  sizeMb,
  coverImage,
}: {
  catalogueId: string;
  hasSource: boolean;
  pageCount: number;
  sizeMb: number;
  coverImage: string | null;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const makeCover = async () => {
    setBusy("Creating cover from page 1…");
    try {
      const blob = await renderCover(`/admin/catalogue-file/${catalogueId}?t=${Date.now()}`);
      const [file] = await uploadFiles([new File([blob], "catalogue-cover.webp", { type: "image/webp" })]);
      await setCatalogueCoverAction(catalogueId, file.url);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the cover");
    } finally {
      setBusy(null);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    if (hasSource && !window.confirm("Replace the current PDF? QR codes stay on the same page numbers and positions.")) return;
    setBusy("Uploading PDF…");
    setProgress(0);
    try {
      const res = await uploadPdf(catalogueId, file, setProgress);
      toast.success(`PDF uploaded · ${res.pageCount} pages`);
      if (res.hotspotsOutside) toast.warning(`${res.hotspotsOutside} QR code(s) are on pages beyond the new last page. They are skipped until moved.`);
      router.refresh();
      await makeCover();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
      setBusy(null);
    } finally {
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <div className="aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-lg border border-line bg-fg/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {coverImage ? <img src={coverImage} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-muted">No cover</div>}
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <p className="text-sm">
          {hasSource ? (
            <>
              <span className="font-medium">{pageCount} pages</span> · {sizeMb} MB
            </>
          ) : (
            <span className="text-muted">No PDF yet. Upload the catalogue PDF to start placing QR codes.</span>
          )}
        </p>
        <input ref={input} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="a-btn a-btn-primary" disabled={!!busy} onClick={() => input.current?.click()}>
            <FileUp className="h-4 w-4" /> {hasSource ? "Replace PDF" : "Upload PDF"}
          </button>
          {hasSource && (
            <button type="button" className="a-btn" disabled={!!busy} onClick={makeCover}>
              <ImageIcon className="h-4 w-4" /> Cover from page 1
            </button>
          )}
        </div>
        {busy && (
          <div className="space-y-1.5">
            <p className="text-xs text-muted">{busy}</p>
            {busy.startsWith("Uploading") && (
              <div className="h-1.5 overflow-hidden rounded-full bg-fg/10">
                <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

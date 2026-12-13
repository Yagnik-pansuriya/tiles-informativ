"use client";

// Loads pdf.js on demand (browser only) and points it at its worker.
let loader: Promise<typeof import("pdfjs-dist")> | null = null;

export function loadPdfjs() {
  loader ??= import("pdfjs-dist").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return pdfjs;
  });
  return loader;
}

export async function openPdf(url: string) {
  const pdfjs = await loadPdfjs();
  // Range requests: only the pages being viewed are downloaded.
  return pdfjs.getDocument({ url, disableAutoFetch: true, disableStream: false, rangeChunkSize: 512 * 1024 }).promise;
}

// Renders page 1 to a WebP blob (used as the catalogue's cover image).
export async function renderCover(url: string, width = 900): Promise<Blob> {
  const doc = await openPdf(url);
  try {
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvas, viewport }).promise;
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not render cover"))), "image/webp", 0.86),
    );
  } finally {
    void doc.destroy();
  }
}

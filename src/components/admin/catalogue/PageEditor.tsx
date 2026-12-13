"use client";

import clsx from "clsx";
import { ChevronLeft, ChevronRight, Crosshair, Link2, Package, Plus, Trash2, X } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { toast } from "sonner";
import { deleteHotspotAction, saveHotspotAction, type SavedHotspot } from "@/app/admin/_actions/catalogue";
import { baseUrlForDomain, hotspotUrl } from "@/lib/catalogue/links";
import { openPdf } from "./pdfjs";
import QrPreview from "./QrPreview";

export type EditorProduct = { id: string; name: string; code: string | null; slug: string; category: string | null; isPublished: boolean };

type Draft = SavedHotspot & { draft?: boolean };

const NEW_ID = "__new__";

export default function PageEditor({
  catalogueId,
  sourceKey,
  pageCount,
  defaultSize,
  showLabels,
  initialHotspots,
  products,
  domains,
}: {
  catalogueId: string;
  sourceKey: string;
  pageCount: number;
  defaultSize: number;
  showLabels: boolean;
  initialHotspots: SavedHotspot[];
  products: EditorProduct[];
  domains: string[];
}) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [aspect, setAspect] = useState(1.4); // height / width of the current page
  const [hotspots, setHotspots] = useState<Draft[]>(initialHotspots);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [previewDomain, setPreviewDomain] = useState(domains[0] ?? "localhost:3000");

  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const baseUrl = baseUrlForDomain(previewDomain);

  // Load the PDF once (re-opened only when a new PDF is uploaded).
  useEffect(() => {
    let live = true;
    let opened: PDFDocumentProxy | null = null;
    openPdf(`/admin/catalogue-file/${catalogueId}?src=${encodeURIComponent(sourceKey)}`)
      .then((d) => {
        opened = d;
        if (live) {
          setLoadError(null);
          setDoc(d);
        }
        else void d.destroy();
      })
      .catch(() => live && setLoadError("Could not open the PDF."));
    return () => {
      live = false;
      if (opened) void opened.destroy();
    };
  }, [catalogueId, sourceKey]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Render the current page to fit the column width.
  useEffect(() => {
    if (!doc || !width || !canvas.current) return;
    let task: RenderTask | null = null;
    let live = true;
    setRendering(true);
    doc.getPage(page).then((p) => {
      if (!live || !canvas.current) return;
      const base = p.getViewport({ scale: 1 });
      setAspect(base.height / base.width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = p.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current;
      c.width = Math.round(viewport.width);
      c.height = Math.round(viewport.height);
      task = p.render({ canvas: c, viewport });
      task.promise.then(
        () => live && setRendering(false),
        () => {},
      );
    });
    return () => {
      live = false;
      task?.cancel();
    };
  }, [doc, page, width]);

  const onPage = hotspots.filter((h) => h.page === page);
  const countByPage = useMemo(() => {
    const m = new Map<number, number>();
    for (const h of hotspots) if (!h.draft) m.set(h.page, (m.get(h.page) ?? 0) + 1);
    return m;
  }, [hotspots]);
  const current = hotspots.find((h) => h.id === selected) ?? null;
  const sizeOf = (h: Draft) => h.size ?? defaultSize;

  const goTo = useCallback(
    (n: number) => {
      const next = Math.min(Math.max(1, n), pageCount);
      setHotspots((hs) => hs.filter((h) => !h.draft));
      setSelected(null);
      setAdding(false);
      setPage(next);
    },
    [pageCount],
  );

  // ← / → change page (when not typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") goTo(page + 1);
      if (e.key === "ArrowLeft") goTo(page - 1);
      if (e.key === "Escape") {
        setAdding(false);
        setHotspots((hs) => hs.filter((h) => !h.draft));
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, page]);

  const clampPos = (x: number, y: number, size: number) => ({
    x: Math.min(Math.max(0, x), 1 - size),
    y: Math.min(Math.max(0, y), 1 - size / aspect),
  });

  const onPageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (!adding) {
      setHotspots((hs) => hs.filter((h) => !h.draft));
      setSelected(null);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const size = defaultSize;
    const pos = clampPos((e.clientX - r.left) / r.width - size / 2, (e.clientY - r.top) / r.height - size / aspect / 2, size);
    setHotspots((hs) => [
      ...hs.filter((h) => !h.draft),
      { id: NEW_ID, draft: true, page, ...pos, size: null, label: "", productId: null, linkPath: null, isActive: true },
    ]);
    setSelected(NEW_ID);
    setAdding(false);
  };

  const patch = (id: string, change: Partial<Draft>) => setHotspots((hs) => hs.map((h) => (h.id === id ? { ...h, ...change } : h)));

  const save = async (h: Draft) => {
    const res = await saveHotspotAction({
      id: h.draft ? undefined : h.id,
      catalogueId,
      page: h.page,
      x: h.x,
      y: h.y,
      size: h.size,
      label: h.label,
      productId: h.productId,
      linkPath: h.linkPath,
      isActive: h.isActive,
    });
    if (!res.ok) {
      toast.error(res.error);
      return false;
    }
    setHotspots((hs) => hs.map((x) => (x.id === h.id ? res.hotspot : x)));
    setSelected(res.hotspot.id);
    return true;
  };

  const remove = async (h: Draft) => {
    if (h.draft) {
      setHotspots((hs) => hs.filter((x) => x.id !== h.id));
      setSelected(null);
      return;
    }
    if (!window.confirm("Delete this QR code?")) return;
    const res = await deleteHotspotAction(catalogueId, h.id);
    if (res.ok) {
      setHotspots((hs) => hs.filter((x) => x.id !== h.id));
      setSelected(null);
      toast.success("QR code deleted");
    }
  };

  // Drag to move; saved hotspots are saved on release.
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const onBoxDown = (e: ReactPointerEvent<HTMLDivElement>, h: Draft) => {
    e.stopPropagation();
    setSelected(h.id);
    const box = e.currentTarget.getBoundingClientRect();
    drag.current = { id: h.id, dx: e.clientX - box.left, dy: e.clientY - box.top, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onBoxMove = (e: ReactPointerEvent<HTMLDivElement>, h: Draft) => {
    const d = drag.current;
    if (!d || d.id !== h.id || !wrap.current) return;
    const r = wrap.current.getBoundingClientRect();
    d.moved = true;
    patch(h.id, clampPos((e.clientX - d.dx - r.left) / r.width, (e.clientY - d.dy - r.top) / r.height, sizeOf(h)));
  };
  const onBoxUp = (h: Draft) => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved && !h.draft) {
      const latest = hotspots.find((x) => x.id === h.id);
      if (latest) void save(latest);
    }
  };

  const usedOn = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const h of hotspots) if (h.productId && !h.draft) m.set(h.productId, [...(m.get(h.productId) ?? []), h.page]);
    return m;
  }, [hotspots]);

  if (!pageCount) return <p className="text-sm text-muted">Upload the catalogue PDF first.</p>;

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      {/* Page viewer */}
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" className="a-btn !p-2" onClick={() => goTo(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <select className="a-input !w-auto !py-1.5" value={page} onChange={(e) => goTo(Number(e.target.value))} aria-label="Page">
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                Page {n} / {pageCount}
                {countByPage.get(n) ? ` · ${countByPage.get(n)} QR` : ""}
              </option>
            ))}
          </select>
          <button type="button" className="a-btn !p-2" onClick={() => goTo(page + 1)} disabled={page >= pageCount} aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button type="button" className={clsx("a-btn ml-auto", adding && "a-btn-primary")} onClick={() => setAdding((a) => !a)}>
            {adding ? <Crosshair className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {adding ? "Click on the page…" : "Add QR"}
          </button>
        </div>

        <div
          ref={wrap}
          className={clsx("relative w-full select-none overflow-hidden rounded-lg border border-line bg-white", adding && "cursor-crosshair")}
          style={{ aspectRatio: `1 / ${aspect}` }}
        >
          <canvas ref={canvas} className="pointer-events-none absolute inset-0 h-full w-full" />
          {(rendering || !doc) && !loadError && <div className="absolute inset-0 animate-pulse bg-fg/5" />}
          {loadError && <p className="absolute inset-0 flex items-center justify-center text-sm text-red-600">{loadError}</p>}
          <div className="absolute inset-0" onClick={onPageClick}>
            {onPage.map((h) => {
              const size = sizeOf(h);
              const url = hotspotUrl({ product: h.productId ? productById.get(h.productId) : null, linkPath: h.linkPath }, baseUrl);
              const label = showLabels ? h.label || (h.productId ? productById.get(h.productId)?.name : "") || "" : "";
              return (
                <div
                  key={h.id}
                  role="button"
                  tabIndex={0}
                  aria-label={label || "QR code"}
                  onPointerDown={(e) => onBoxDown(e, h)}
                  onPointerMove={(e) => onBoxMove(e, h)}
                  onPointerUp={() => onBoxUp(h)}
                  className={clsx(
                    "absolute cursor-move touch-none rounded-[3px] bg-white p-[3%] shadow-md ring-2 transition-shadow",
                    selected === h.id ? "z-10 ring-primary" : "ring-black/15 hover:ring-primary/60",
                    !h.isActive && "opacity-40",
                    h.draft && "ring-amber-500",
                  )}
                  style={{ left: `${h.x * 100}%`, top: `${h.y * 100}%`, width: `${size * 100}%` }}
                >
                  {url ? (
                    <QrPreview value={url} className="aspect-square w-full" />
                  ) : (
                    <div className="flex aspect-square w-full items-center justify-center bg-fg/5 text-[9px] text-muted">choose</div>
                  )}
                  {label && <p className="mt-0.5 truncate text-center text-[clamp(5px,0.9vw,9px)] font-semibold leading-tight text-black">{label}</p>}
                </div>
              );
            })}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">
          Tip: click <strong>Add QR</strong>, then click next to a product. Drag a QR to move it. ← / → change page.
        </p>
      </div>

      {/* Side panel */}
      <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
        {domains.length > 1 && (
          <label className="block">
            <span className="a-label">Preview links for</span>
            <select className="a-input" value={previewDomain} onChange={(e) => setPreviewDomain(e.target.value)}>
              {domains.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        )}

        {current ? (
          <HotspotPanel
            key={current.id}
            hotspot={current}
            defaultSize={defaultSize}
            products={products}
            usedOn={usedOn}
            url={hotspotUrl({ product: current.productId ? productById.get(current.productId) : null, linkPath: current.linkPath }, baseUrl)}
            onChange={(c) => {
              const next = { ...current, ...c };
              if (c.size !== undefined) Object.assign(next, clampPos(next.x, next.y, sizeOf(next)));
              patch(current.id, next);
            }}
            onSave={() => save(current)}
            onDelete={() => remove(current)}
            onClose={() => {
              setHotspots((hs) => hs.filter((h) => !h.draft));
              setSelected(null);
            }}
          />
        ) : (
          <div className="rounded-xl border border-line p-4">
            <p className="text-sm font-medium">QR codes on page {page}</p>
            {onPage.length ? (
              <ul className="mt-3 space-y-1">
                {onPage.map((h) => {
                  const p = h.productId ? productById.get(h.productId) : null;
                  return (
                    <li key={h.id}>
                      <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-fg/5" onClick={() => setSelected(h.id)}>
                        {p ? <Package className="h-3.5 w-3.5 shrink-0 text-muted" /> : <Link2 className="h-3.5 w-3.5 shrink-0 text-muted" />}
                        <span className="truncate">{h.label || p?.name || h.linkPath}</span>
                        {!h.isActive && <span className="ml-auto text-[10px] text-muted">off</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-muted">None yet. Click “Add QR” and then click on the page.</p>
            )}
            <p className="mt-4 border-t border-line pt-3 text-xs text-muted">
              {hotspots.filter((h) => !h.draft).length} QR codes in this catalogue, on {countByPage.size} pages.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function HotspotPanel({
  hotspot,
  defaultSize,
  products,
  usedOn,
  url,
  onChange,
  onSave,
  onDelete,
  onClose,
}: {
  hotspot: Draft;
  defaultSize: number;
  products: EditorProduct[];
  usedOn: Map<string, number[]>;
  url: string | null;
  onChange: (c: Partial<Draft>) => void;
  onSave: () => Promise<boolean>;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"product" | "link">(hotspot.linkPath ? "link" : "product");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const chosen = products.find((p) => p.id === hotspot.productId) ?? null;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? products.filter((p) => `${p.name} ${p.code ?? ""} ${p.category ?? ""}`.toLowerCase().includes(q)) : products;
    return list.slice(0, 40);
  }, [products, query]);

  const submit = async () => {
    setSaving(true);
    const ok = await onSave();
    setSaving(false);
    if (ok) toast.success(hotspot.draft ? "QR code added" : "QR code saved");
  };

  return (
    <div className="rounded-xl border border-line p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium">{hotspot.draft ? "New QR code" : "Edit QR code"}</p>
        <button type="button" className="a-btn !p-1.5" onClick={onClose} aria-label="Close">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-fg/5 p-1 text-xs">
        {(["product", "link"] as const).map((m) => (
          <button
            key={m}
            type="button"
            className={clsx("rounded-md py-1.5", mode === m ? "bg-surface font-medium shadow-sm" : "text-muted")}
            onClick={() => {
              setMode(m);
              onChange(m === "product" ? { linkPath: null } : { productId: null });
            }}
          >
            {m === "product" ? "Product page" : "Custom link"}
          </button>
        ))}
      </div>

      {mode === "product" ? (
        <div className="space-y-2">
          {chosen && (
            <div className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm">
              <Package className="h-4 w-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate font-medium">{chosen.name}</span>
              {!chosen.isPublished && <span className="text-[10px] text-amber-700">unpublished</span>}
            </div>
          )}
          <input className="a-input" placeholder="Search products by name or code…" value={query} onChange={(e) => setQuery(e.target.value)} autoFocus={hotspot.draft} />
          <ul className="max-h-56 overflow-y-auto rounded-lg border border-line">
            {matches.map((p) => {
              const pages = usedOn.get(p.id)?.filter((n) => !(p.id === hotspot.productId && n === hotspot.page));
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className={clsx("flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-fg/5", p.id === hotspot.productId && "bg-primary/10")}
                    onClick={() => onChange({ productId: p.id, linkPath: null })}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {p.name}
                      {p.code && <span className="text-muted"> · {p.code}</span>}
                    </span>
                    {pages?.length ? <span className="shrink-0 text-[10px] text-muted">p. {pages.join(", ")}</span> : null}
                  </button>
                </li>
              );
            })}
            {!matches.length && <li className="px-3 py-2 text-xs text-muted">No products match.</li>}
          </ul>
        </div>
      ) : (
        <label className="block">
          <span className="a-label">Link</span>
          <input
            className="a-input"
            placeholder="/contact or https://…"
            value={hotspot.linkPath ?? ""}
            onChange={(e) => onChange({ linkPath: e.target.value || null, productId: null })}
          />
          <span className="mt-1 block text-xs text-muted">A path like /contact opens on the domain the catalogue was downloaded from.</span>
        </label>
      )}

      <div className="mt-4 space-y-3">
        <label className="block">
          <span className="a-label">Label under QR</span>
          <input className="a-input" maxLength={80} placeholder={chosen?.name ?? "Optional"} value={hotspot.label} onChange={(e) => onChange({ label: e.target.value })} />
        </label>
        <label className="block">
          <span className="a-label">
            Size · {Math.round((hotspot.size ?? defaultSize) * 1000) / 10}% of page width {hotspot.size == null && "(default)"}
          </span>
          <input
            type="range"
            min={3}
            max={20}
            step={0.5}
            value={(hotspot.size ?? defaultSize) * 100}
            onChange={(e) => onChange({ size: Number(e.target.value) / 100 })}
            className="w-full accent-[var(--primary)]"
          />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          Active
          <input type="checkbox" checked={hotspot.isActive} onChange={(e) => onChange({ isActive: e.target.checked })} className="h-4 w-4 accent-[var(--primary)]" />
        </label>
        {url && <p className="break-all rounded-lg bg-fg/5 px-3 py-2 text-[11px] text-muted">{url}</p>}
      </div>

      <div className="mt-4 flex gap-2">
        <button type="button" className="a-btn a-btn-primary flex-1" onClick={submit} disabled={saving || (!hotspot.productId && !hotspot.linkPath)}>
          {saving ? "Saving…" : hotspot.draft ? "Add QR code" : "Save"}
        </button>
        <button type="button" className="a-btn a-btn-danger !px-3" onClick={onDelete} aria-label="Delete QR code">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

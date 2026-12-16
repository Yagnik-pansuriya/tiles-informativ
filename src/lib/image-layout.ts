// Per-device display settings for About page images (size, crop, grid columns).
// Shared by the settings schema, the public page (CSS variables) and the admin preview.
import { z } from "zod";

export const DEVICES = ["desktop", "tablet", "mobile"] as const;
export type Device = (typeof DEVICES)[number];

// Breakpoints match Tailwind md / lg: mobile < 768px ≤ tablet < 1024px ≤ desktop.
export const DEVICE_META: Record<Device, { label: string; width: number }> = {
  desktop: { label: "Laptop / desktop", width: 1280 },
  tablet: { label: "Tablet", width: 820 },
  mobile: { label: "Mobile", width: 390 },
};

export const IMAGE_RATIOS = ["21/9", "16/9", "3/2", "16/10", "4/3", "1/1", "4/5", "3/4", "9/16"] as const;
export const IMAGE_FITS = ["cover", "contain"] as const;
export const IMAGE_POSITIONS = ["center", "top", "bottom", "left", "right"] as const;

export type ImageView = {
  ratio: string;
  // Fixed height in px; 0 uses the ratio instead. For icons this is the icon size.
  height: number;
  // Percent of the available width.
  width: number;
  fit: (typeof IMAGE_FITS)[number];
  position: (typeof IMAGE_POSITIONS)[number];
  // Images per row (grids only).
  columns: number;
};
export type ImageLayout = Record<Device, ImageView>;

const view = (d: ImageView) =>
  z
    .object({
      ratio: z.string().regex(/^\d{1,2}\/\d{1,2}$/).catch(d.ratio).default(d.ratio),
      height: z.coerce.number().int().min(0).max(1600).catch(d.height).default(d.height),
      width: z.coerce.number().int().min(20).max(100).catch(d.width).default(d.width),
      fit: z.enum(IMAGE_FITS).catch(d.fit).default(d.fit),
      position: z.enum(IMAGE_POSITIONS).catch(d.position).default(d.position),
      columns: z.coerce.number().int().min(1).max(6).catch(d.columns).default(d.columns),
    })
    .catch(d)
    .default(d);

const base: ImageView = { ratio: "16/9", height: 0, width: 100, fit: "cover", position: "center", columns: 1 };
const v = (o: Partial<ImageView>): ImageView => ({ ...base, ...o });

export function layoutSchema(d: ImageLayout) {
  return z.object({ desktop: view(d.desktop), tablet: view(d.tablet), mobile: view(d.mobile) }).catch(d).default(d);
}

export type AboutImageSlot = "banner" | "gallery" | "map" | "certificates" | "certificateWall" | "journey";

// kind: single image, grid of images, or small square icon.
// desktopSpan: share of the page width the image sits in on desktop (for the preview).
export const ABOUT_IMAGE_SLOTS: Record<AboutImageSlot, { kind: "single" | "grid" | "icon"; desktopSpan: number; defaults: ImageLayout }> = {
  banner: {
    kind: "single",
    desktopSpan: 1,
    defaults: { desktop: v({ ratio: "21/9" }), tablet: v({ ratio: "21/9" }), mobile: v({ ratio: "4/5" }) },
  },
  gallery: {
    kind: "grid",
    desktopSpan: 1,
    defaults: { desktop: v({ ratio: "4/5", columns: 4 }), tablet: v({ ratio: "4/5", columns: 4 }), mobile: v({ ratio: "4/5", columns: 2 }) },
  },
  map: {
    kind: "single",
    desktopSpan: 8 / 12,
    defaults: { desktop: v({ ratio: "3/2", fit: "contain" }), tablet: v({ ratio: "3/2", fit: "contain" }), mobile: v({ ratio: "3/2", fit: "contain" }) },
  },
  certificates: {
    kind: "single",
    desktopSpan: 7 / 12,
    defaults: { desktop: v({ ratio: "16/10", fit: "contain" }), tablet: v({ ratio: "16/10", fit: "contain" }), mobile: v({ ratio: "16/10", fit: "contain" }) },
  },
  certificateWall: {
    kind: "grid",
    desktopSpan: 1,
    defaults: {
      desktop: v({ ratio: "3/4", fit: "contain", columns: 5 }),
      tablet: v({ ratio: "3/4", fit: "contain", columns: 3 }),
      mobile: v({ ratio: "3/4", fit: "contain", columns: 2 }),
    },
  },
  journey: {
    kind: "icon",
    desktopSpan: 1,
    defaults: { desktop: v({ height: 80, fit: "contain" }), tablet: v({ height: 80, fit: "contain" }), mobile: v({ height: 64, fit: "contain" }) },
  },
};

const PREFIX: Record<Device, string> = { mobile: "--m", tablet: "--t", desktop: "--d" };

// Resolved CSS values for one device.
export function viewCss(view: ImageView, kind: "single" | "grid" | "icon") {
  const icon = kind === "icon";
  return {
    ar: icon ? "1 / 1" : view.height ? "auto" : view.ratio.replace("/", " / "),
    h: view.height ? `${view.height}px` : "auto",
    w: icon ? `${view.height || 80}px` : `${view.width}%`,
    fit: view.fit,
    pos: view.position,
    cols: String(view.columns),
  };
}

// CSS variables read by the .rimg-* classes in globals.css (switched per breakpoint there).
export function layoutVars(layout: ImageLayout, kind: "single" | "grid" | "icon"): React.CSSProperties {
  const out: Record<string, string> = {};
  for (const d of DEVICES) for (const [k, val] of Object.entries(viewCss(layout[d], kind))) out[`${PREFIX[d]}-${k}`] = val;
  return out as React.CSSProperties;
}

// Any device shows the image uncropped (parallax zoom would crop it, so it is skipped).
export const anyContain = (layout: ImageLayout) => DEVICES.some((d) => layout[d].fit === "contain");

// Renders placeholder imagery from the generated GLB models using headless Chrome.
// Run: npm run assets:render  (needs Chrome/Chromium + ffmpeg; set CHROME_PATH if not auto-found)
// Outputs into public/seed/{products,categories,hero} plus story/about/og images.
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import puppeteer, { type Page } from "puppeteer-core";
import sharp from "sharp";
import { seedCategories, seedProducts } from "../../prisma/seed-data";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public/seed");
const ONLY_VIDEO = process.argv.includes("--video-only");
const SKIP_VIDEO = process.argv.includes("--no-video");

const CHROME =
  process.env.CHROME_PATH ||
  ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(existsSync);

const MIME: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".glb": "model/gltf-binary" };

// Light studio backdrops to match the light site theme.
const BG = {
  studio: { top: "#f1ece4", bottom: "#d8d0c3", glow: "rgba(255,255,255,0.55)" },
  porcelain: { top: "#f8f6f2", bottom: "#e4ded4", glow: "rgba(255,255,255,0.7)" },
  mist: { top: "#eef4f5", bottom: "#cfdde0", glow: "rgba(255,255,255,0.65)" },
  sand: { top: "#efe6d8", bottom: "#d6c7b0", glow: "rgba(255,250,240,0.6)" },
  clay: { top: "#f5ebe2", bottom: "#ddc8b6", glow: "rgba(255,248,240,0.6)" },
};
const CATEGORY_BG: (keyof typeof BG)[] = ["porcelain", "mist", "sand", "clay", "mist", "porcelain"];

type Model = { url: string; pos?: number[]; scale?: number; rotY?: number };
type Spec = {
  width: number;
  height: number;
  bg: { top: string; bottom: string; glow?: string };
  models: Model[];
  extras?: { size: number[]; pos: number[]; color: string; rough?: number; metal?: number }[];
  camera: { pos: number[]; target: number[]; fov?: number };
  key?: { pos?: number[]; intensity?: number; color?: string };
  shadow?: number;
  envIntensity?: number;
};

type RenderWindow = { setupScene: (s: Spec) => Promise<boolean>; renderFrame: (angle: number, keyShift: number) => string };

const model = (slug: string) => `/public/seed/models/${slug}.glb`;

// Camera framing per product shape (models are normalised to a 1-unit box).
function productCamera(slug: string) {
  if (slug.includes("tile") || slug.includes("mosaic")) return { pos: [0, 1.75, 1.75], target: [0, 0, 0], fov: 32 };
  if (slug.includes("column") || slug.includes("mixer") || slug.includes("shower"))
    return { pos: [1.5, 0.75, 2.3], target: [0, 0.45, 0], fov: 30 };
  return { pos: [1.55, 1.15, 2.25], target: [0, 0.28, 0], fov: 30 };
}

async function shot(page: Page, spec: Spec, angle = 0) {
  await page.evaluate((s) => (window as unknown as RenderWindow).setupScene(s), spec);
  const dataUrl: string = await page.evaluate((a) => (window as unknown as RenderWindow).renderFrame(a, 0), angle);
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

async function save(buf: Buffer, rel: string) {
  const file = path.join(OUT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  const img = sharp(buf);
  if (rel.endsWith(".webp")) await img.webp({ quality: 84 }).toFile(file);
  else await img.jpeg({ quality: 86, mozjpeg: true }).toFile(file);
  console.log("✓", path.relative(ROOT, file));
}

function serve(): Promise<{ url: string; close: () => void }> {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent((req.url || "/").split("?")[0]);
    const file = path.join(ROOT, rel === "/" ? "scripts/assets/render.html" : rel);
    if (!file.startsWith(ROOT) || !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      resolve({ url: `http://127.0.0.1:${port}/`, close: () => server.close() });
    }),
  );
}

// Scene used for the hero video: Orbit basin + Arc mixer on a stone plinth.
const heroScene = (width: number, height: number): Spec => ({
  width,
  height,
  bg: BG.porcelain,
  extras: [
    { size: [1.1, 0.85, 0.8], pos: [0.1, 0.425, 0], color: "#cdbfac", rough: 0.85 },
    { size: [3.2, 2.2, 0.08], pos: [0.1, 1.1, -0.75], color: "#ece7df", rough: 0.95 },
  ],
  models: [
    { url: model("orbit-vessel-basin"), scale: 0.6, pos: [0.1, 0.85, 0.06] },
    { url: model("arc-basin-mixer"), scale: 0.42, pos: [0.1, 0.85, -0.2] },
  ],
  camera: { pos: [0.95, 1.38, 1.7], target: [-0.24, 1.0, 0], fov: 30 },
  key: { pos: [2.2, 3.6, 2.4], intensity: 2.6 },
  shadow: 0.28,
});

async function main() {
  if (!CHROME) throw new Error("Chrome not found. Set CHROME_PATH to a Chrome/Chromium binary.");
  const server = await serve();
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
  });
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("page error:", e));
  await page.goto(server.url);
  await page.waitForFunction("window.ready === true", { timeout: 30000 });

  try {
    if (!ONLY_VIDEO) {
      // Product covers + 3 gallery angles each
      for (const p of seedProducts) {
        const cam = productCamera(p.slug);
        const base = { models: [{ url: model(p.slug) }], camera: cam };
        await save(await shot(page, { ...base, width: 1200, height: 1200, bg: BG.studio }), `products/${p.slug}/cover.webp`);
        const angles: [number, keyof typeof BG][] = [[0.9, "porcelain"], [-0.8, "sand"], [2.6, "mist"]];
        for (const [i, [angle, bg]] of angles.entries()) {
          await save(await shot(page, { ...base, width: 1600, height: 1200, bg: BG[bg] }, angle), `products/${p.slug}/gallery-${i + 1}.webp`);
        }
      }

      // Category portraits use their first product
      for (const [i, c] of seedCategories.entries()) {
        const p = seedProducts.find((x) => x.category === c.slug)!;
        const cam = productCamera(p.slug);
        await save(
          await shot(page, { width: 1000, height: 1250, bg: BG[CATEGORY_BG[i % CATEGORY_BG.length]], models: [{ url: model(p.slug) }], camera: { ...cam, fov: 34 } }, 0.5),
          `categories/${c.slug}.webp`,
        );
      }

      // Hero stills, editorial images and the default social share image
      await save(await shot(page, heroScene(1920, 1080), 0.2), "hero/hero-1.jpg");
      await save(
        await shot(page, {
          width: 1920,
          height: 1080,
          bg: BG.sand,
          models: [
            { url: model("marmo-statuario-tile"), scale: 3.4, pos: [0, 0, 0] },
            { url: model("lune-freestanding-tub"), scale: 1.7, pos: [0.15, 0.012, 0], rotY: 0.25 },
          ],
          camera: { pos: [0.2, 2.2, 3.6], target: [0.15, 0.25, 0], fov: 32 },
          key: { pos: [-2, 4, 2], intensity: 2.6 },
        }),
        "hero/hero-2.jpg",
      );
      await save(
        await shot(page, {
          width: 1600,
          height: 1100,
          bg: BG.mist,
          extras: [{ size: [6, 3, 0.06], pos: [0, 1.5, -0.45], color: "#e9e5de", rough: 0.4 }],
          models: [
            { url: model("aria-wall-hung-wc"), scale: 0.55, pos: [-0.35, 0.28, -0.15] },
            { url: model("slate-rectangular-basin"), scale: 0.6, pos: [0.45, 0.62, -0.18] },
            { url: model("cubo-square-mixer"), scale: 0.22, pos: [0.45, 0.76, -0.38] },
          ],
          camera: { pos: [0.75, 0.95, 1.75], target: [0.05, 0.5, -0.2], fov: 34 },
        }),
        "story.jpg",
      );
      await save(
        await shot(page, {
          width: 1600,
          height: 1100,
          bg: BG.studio,
          models: [
            { url: model("terra-hex-mosaic"), scale: 2.6, pos: [0, 0, 0] },
            { url: model("nova-one-piece-wc"), scale: 0.78, pos: [-0.35, 0.014, 0] },
            { url: model("linea-shower-column"), scale: 1.25, pos: [0.55, 0.014, -0.3] },
          ],
          camera: { pos: [1.4, 1.7, 2.9], target: [0.05, 0.5, 0], fov: 34 },
        }),
        "about.jpg",
      );
      await save(await shot(page, heroScene(1200, 630), 0.2), "og-default.jpg");
    }

    if (!SKIP_VIDEO) {
      // Seamless 6 s hero loop: camera sways and the key light drifts, then encode with ffmpeg.
      const frames = 150;
      const dir = await mkdtemp(path.join(os.tmpdir(), "hero-frames-"));
      await page.evaluate((s) => (window as unknown as RenderWindow).setupScene(s), heroScene(1280, 720));
      for (let i = 0; i < frames; i++) {
        const t = (i / frames) * Math.PI * 2;
        const dataUrl: string = await page.evaluate((a, k) => (window as unknown as RenderWindow).renderFrame(a, k), Math.sin(t) * 0.38, t);
        await writeFile(path.join(dir, `f${String(i).padStart(4, "0")}.png`), Buffer.from(dataUrl.split(",")[1], "base64"));
        if (i % 25 === 0) console.log(`  frame ${i}/${frames}`);
      }
      await mkdir(path.join(OUT, "hero"), { recursive: true });
      const mp4 = path.join(OUT, "hero/hero-loop.mp4");
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "25", "-i", path.join(dir, "f%04d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", "-preset", "slow", "-movflags", "+faststart", "-an", mp4]);
      await save(await sharp(path.join(dir, "f0000.png")).png().toBuffer(), "hero/hero-loop-poster.jpg");
      console.log("✓", path.relative(ROOT, mp4));
      await rm(dir, { recursive: true, force: true });
    }
  } finally {
    await browser.close();
    server.close();
  }
}

await main();

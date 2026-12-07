# Project plan & management

Living document for the **tiles-informativ** website. Update the checklists as work progresses.

## 1. Goal

An informational (no pricing, no checkout) website for a ceramic washroom brand that feels
premium and modern: real-time 3D products, scroll-driven animation, and an admin panel that lets a
non-developer manage every product, banner, text, colour and SEO field.

## 2. Status

| Area                                   | Status  |
| -------------------------------------- | ------- |
| Public site (home, products, product detail, collections, about, contact) | ✅ Done |
| 3D: hero model slides, home showcase, product scroll story, fullscreen viewer | ✅ Done |
| Scroll animations (reveals, split headings, parallax, pinned sections, horizontal gallery) | ✅ Done |
| Admin auth (login, lockout, rate limit, roles, sessions, logout everywhere) | ✅ Done |
| Admin CRUD: products, collections, hero banners, media library | ✅ Done |
| Admin customisation: brand, colours, fonts, radius, effects, home sections, about/contact/social | ✅ Done |
| SEO: per product/collection/page, global defaults, sitemap, robots, JSON-LD, OG, audit | ✅ Done |
| Mock data migration + generated placeholder images / video / GLB | ✅ Done |
| VPS deployment guide (PM2 + nginx alongside existing project) | ✅ Done |
| Real brand name, logo, photos, GLB models  | ⏳ Waiting on client |
| Domain + production deploy                 | ⏳ Pending |

## 3. Architecture

```
Browser ──► nginx (SSL, /media from disk) ──► Next.js (127.0.0.1:3005, PM2)
                                                 ├─ Public pages: prerendered, cached by tag
                                                 ├─ /admin: session-gated, per request
                                                 ├─ Server Actions (all admin writes)
                                                 ├─ /api/admin/upload (multipart uploads)
                                                 └─ Prisma ──► SQLite file (shared/data/app.db)
```

**Caching model (Next.js Cache Components).** Every public read in `src/lib/data.ts` is a
`"use cache"` function tagged `settings | hero | categories | products | page-seo`. Public pages are
prerendered as static HTML. When an admin saves, the server action calls `updateTag(tag)`, which
expires exactly the affected cached data and pages; the next visitor gets freshly rendered pages.
Visitors therefore always get static-speed pages, and admin edits are live immediately.

**Auth.** `src/proxy.ts` does an optimistic redirect for `/admin/*`; real checks happen in
`src/lib/auth/dal.ts` (`requireAdmin`, `requireSuperAdmin`) inside every admin page, server action
and API route. Sessions are HS256 JWTs (12 h) in an httpOnly, SameSite=Lax cookie and carry the
user's `tokenVersion`, so changing a password or "sign out everywhere" invalidates all sessions.
5 failed logins lock an account for 15 minutes; there is also a per-IP limit.

## 4. Folder structure

```
prisma/
  schema.prisma        data model
  migrations/          SQL migrations (commit these)
  seed.ts, seed-data.ts  mock catalogue + first admin
scripts/assets/        GLB builder + headless renderer for placeholder media
public/seed/           generated placeholder images, video, GLB models
src/
  app/(site)/          public pages
  app/admin/           login + admin panel ((panel) group) + _actions (server actions)
  app/api/admin/upload upload endpoint
  app/media/[...path]  serves uploaded files (nginx serves them directly in production)
  components/site      header, footer, cards, reveal + scroll helpers
  components/home      home sections (hero, showcase, collections, story, gallery, stats, CTA)
  components/product   scroll story, 3D viewer modal, gallery
  components/three     three.js stage, model normaliser, scroll-driven + showcase models
  components/admin     admin UI kit, forms, media library, SEO panel
  lib/                 db, auth, data (cached reads), settings schema, SEO, storage
deploy/                PM2, nginx, deploy + backup scripts
docs/                  this plan + server guide
```

## 5. Data model (summary)

| Model        | Purpose                                                                    |
| ------------ | -------------------------------------------------------------------------- |
| `Product`    | Content, media (cover, gallery, GLB + scale), features, specs, finishes, scroll-story highlights, SEO fields, publish/featured/order |
| `Category`   | Collections with image, order, visibility and SEO                          |
| `HeroSlide`  | Home banner slides: IMAGE / VIDEO / MODEL, text, CTA, overlay, alignment, order |
| `Setting`    | JSON groups: `brand`, `theme`, `contact`, `social`, `seo`, `home`, `about` — validated by `src/lib/settings-schema.ts` |
| `PageSeo`    | SEO overrides for static pages (`/`, `/products`, `/collections`, `/about`, `/contact`) |
| `MediaAsset` | Media library index (uploads + registered placeholder files)               |
| `AdminUser`  | Admins with role `SUPER_ADMIN` / `EDITOR`, lockout and session version     |
| `ActivityLog`| Who changed what, shown on the dashboard                                    |

Adding a field: edit `prisma/schema.prisma` → `npm run db:migrate -- --name what-changed` →
commit the new folder in `prisma/migrations/` → production runs `prisma migrate deploy` in
`deploy/deploy.sh`.

Adding a new admin-editable text: add it to the relevant group in `src/lib/settings-schema.ts`
with a default (old saved settings keep working), render it in the page, and add an input to the
matching admin form.

## 6. Content hand-over checklist (for the client)

- [ ] Final brand name, tagline, logo (SVG/PNG, transparent), favicon
- [ ] Brand colours and preferred fonts (or pick from the presets in admin)
- [ ] Product list per collection: name, model code, short + full description, features, specs, finishes
- [ ] Product photography (cover 1:1 or 4:5, gallery 4:3), min. 1600 px
- [ ] GLB models per product (see guidelines below)
- [ ] Hero banner images (1920×1080+) or videos (MP4, muted, ≤ 8 MB, 10–20 s loop)
- [ ] Contact details, showroom address, map embed URL, social links
- [ ] About page text and image
- [ ] Domain name + DNS access

### GLB model guidelines

- Binary glTF (`.glb`), Y-up, real-world scale not required (the site auto-fits every model).
- Keep under ~5 MB and ~200k triangles for smooth mobile performance; Draco compression is supported.
- PBR materials (metal/roughness). Bake small details into normal maps rather than geometry.
- Origin does not matter — models are centred and placed on the floor automatically.
- Use **Model display scale** on the product to make large items (bathtubs) appear larger.

## 7. Roadmap / ideas

- [ ] Real content swap-in (section 6)
- [ ] Production deploy (docs/SERVER.md) + Google Search Console + sitemap submission
- [ ] Enquiry form with email notification (needs SMTP or an email service)
- [ ] Downloadable spec sheets (PDF) per product
- [ ] Finish switcher that recolours the 3D model per finish
- [ ] Multi-language content
- [ ] Automated tests (Playwright) for admin flows

## 8. Conventions

- Public data access only through `src/lib/data.ts` (cached + tagged). Admin writes only through
  server actions in `src/app/admin/_actions/`, which must call `requireAdmin()` first and
  `updateTag()` for every tag they affect.
- Client components that read the URL (`usePathname`, `useSearchParams`) on public pages must sit
  inside `<Suspense>` (Cache Components requirement — otherwise regenerating pages after an admin
  edit fails).
- Uploads go through `src/lib/storage.ts` (type allow-list, size limit, image re-encoding, GLB magic-byte check).
- Run `npm run lint`, `npm run typecheck` and `npm run build` before pushing.

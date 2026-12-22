# tiles-informativ

Informational website for a ceramic sanitaryware / washroom brand (basins, water closets, faucets,
showers, bathtubs, tiles) with a full admin panel. No prices or checkout — products, images,
3D models and information only.

- **Public site:** animated, 3D-driven (three.js), scroll-based storytelling, fully responsive.
- **Admin panel (`/admin`):** products, collections, hero banners (image / video / 3D), media
  library, brand & theme customisation, home page builder, about/contact content, full SEO
  management, admin users.

> The brand is **Selloza Sanitaryware** (sellozasanitaryware.com / .in). The catalogue (57 products, 11 categories)
> and About content come from the Selloza brochure — see *Catalogue* below.

## Tech stack

| Layer      | Choice                                                                 |
| ---------- | ---------------------------------------------------------------------- |
| Framework  | Next.js 16 (App Router, Cache Components / partial prerendering), React 19, TypeScript |
| Styling    | Tailwind CSS v4, theme tokens driven by admin settings                  |
| 3D         | three.js, @react-three/fiber, @react-three/drei                          |
| Motion     | GSAP + ScrollTrigger, Lenis smooth scroll, CSS reveal system             |
| Database   | Prisma 7 + SQLite (single file; switchable to PostgreSQL)                |
| Auth       | Own implementation: bcrypt passwords, signed JWT in httpOnly cookie, lockout + rate limit |
| Media      | Uploads to disk (`UPLOAD_DIR`), images re-encoded to WebP with sharp     |

## Quick start (local)

Requires Node.js 20.9+.

```bash
npm install                # also runs prisma generate
cp .env.example .env       # then set AUTH_SECRET (openssl rand -base64 48)
npm run setup              # migrate + seed mock data + first admin
npm run dev                # http://localhost:3000
```

Admin: <http://localhost:3000/admin> — `admin@example.com` / `Admin@12345` (from `.env`).
Change the password right after signing in (**My account**).

## Scripts

| Script                   | What it does                                                        |
| ------------------------ | ------------------------------------------------------------------- |
| `npm run dev`            | Dev server                                                          |
| `npm run build` / `start`| Production build / server                                           |
| `npm run lint`           | ESLint                                                              |
| `npm run typecheck`      | Generate route types + `tsc`                                        |
| `npm run setup`          | `prisma generate` + `migrate deploy` + seed                         |
| `npm run db:migrate`     | Create a new migration after editing `prisma/schema.prisma`         |
| `npm run db:deploy`      | Apply pending migrations (production)                               |
| `npm run db:seed`        | Upsert mock data (add `-- --reset` to wipe products/collections/slides first) |
| `npm run db:reset`       | Drop the DB, re-run all migrations and the seed                     |
| `npm run db:studio`      | Prisma Studio (DB browser)                                          |
| `npm run catalogue:models` | Build the 51 public catalogue GLBs |
| `npm run catalogue:check` | Validate the GLBs and check lid clearance |
| `npm run catalogue:sync` | Import the catalogue if its version changed (`-- --force` to re-import now) |

## Catalogue

`prisma/catalogue.ts` holds every product (sizes, outlet, flushing, features, colours) from the Selloza
brochure plus the About / home / contact content. Built assets are committed under `public/catalogue/`:

- `products/<slug>/cover|wide|photo|drawing.webp` — studio shots from the product photo folder, photos and
  technical drawings cropped from the brochure (`npm run catalogue:images -- --photos selloza/selloza --pages <dir>`,
  pages rendered with `scripts/catalogue/render-brochure.py`).
- `models/<slug>.glb` — see the [model checklist](docs/catalogue-models.md) and
  [before and after views](docs/catalogue-review.pdf). Use
  `npm run catalogue:models -- --only casio,mega` for a targeted rebuild.
  The builder skips the six archived accessory models. The public site hides their 3D controls.
  You can upload a scanned or CAD model in Admin → Products.
- `brand/*` — factory, certificate, map and hero images from the brochure.

`npm run catalogue:sync` (run by `deploy/deploy.sh`) replaces all products and categories **once per
`CATALOGUE_VERSION`**; bump the version in `prisma/catalogue.ts` to push catalogue changes to the live site.

### Perryware E.W.C. – S

Run `npm run catalogue:models -- --only perryware-ewc-s` to rebuild the
[Perryware GLB](public/catalogue/models/perryware-ewc-s.glb) from `scripts/catalogue/perryware.mts`.
The ceramic body measures 555 × 375 × 410 mm. The rear support, exposed S-trap and recessed
fixing holes are estimated from the factory photos in the first report in `issuesin modle.docx`.
See the [before and after views](docs/perryware-ewc-s-comparison.webp).

### Selvo Concealed E.W.C. – S

Run `npm run catalogue:models -- --only selvo-concealed-ewc-s` to rebuild the
[Selvo GLB](public/catalogue/models/selvo-concealed-ewc-s.glb) from `scripts/catalogue/selvo.mts`.
The 590 × 370 × 410 mm dimensions describe the ceramic body. The rear contours and mounting
holes are estimated from the factory photo. See the [before and after views](docs/selvo-comparison.webp).

For future replacements at the same path, update the cache key in `NormalizedModel.tsx`.
Replacing a file at its existing catalogue path requires no database import.

## Documentation

- [docs/PLANNING.md](docs/PLANNING.md) — architecture, data model, features, roadmap, conventions.
- [docs/SERVER.md](docs/SERVER.md) — deploying on the VPS next to the existing project
  (PM2, nginx, SSL, backups, updates).

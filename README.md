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
- `models/<slug>.glb` — see the [GLB review checklist](docs/glb-review-checklist.md),
  [DOCX image index](docs/catalogue-models.md#reference-checklist) and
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
The ceramic body measures 555 × 375 × 410 mm, with a 300 × 340 mm opening and 160 mm
between the hinge centres. The closed lid brings the overall height to 456 mm. The rear
support, exposed S-trap, foot contour and fixing hole spacing are estimates from the
factory view in images 73 and 47 of `issuesin modle.docx`. Image 54 marks the original rim issue.
See the [before and after views](docs/perryware-ewc-s-comparison.webp).

### Perryware E.W.C. – P

Run `npm run catalogue:models -- --only perryware-ewc-p` to rebuild the
[Perryware P GLB](public/catalogue/models/perryware-ewc-p.glb) from `scripts/catalogue/perryware.mts`.
The ceramic measures 540 × 375 × 410 mm. The horizontal outlet centre is 180 mm
above the floor. The bowl opening measures 300 × 340 mm and the hinge centres are
160 mm apart. Image 43 in `issuesin modle.docx` marks the rim and fixing holes.
The rear support, bend and fixing positions follow the factory view in image 30
and are estimates. See the [before and after views](docs/perryware-ewc-p-comparison.webp).

### Selvo Concealed E.W.C. – S

Run `npm run catalogue:models -- --only selvo-concealed-ewc-s` to rebuild the
[Selvo GLB](public/catalogue/models/selvo-concealed-ewc-s.glb) from `scripts/catalogue/selvo.mts`.
The 590 × 370 × 410 mm dimensions describe the ceramic body. The opening measures
295 × 335 mm, with 18 mm hinge sockets on 160 mm centres. Image 46 in
`issuesin modle.docx` marks the upper groove and the rear housing. Factory image 15
shows a short ledge under the bowl, a curved recess rising into the rear deck
and a domed cover over the trap. Two small mounting holes sit on the lower ledge.
The rear curve and hole spacing are estimates. The opposite side mirrors the
photographed side. See the [before and after views](docs/selvo-comparison.webp).

### Euro tabletop basin

Run `npm run catalogue:models -- --only euro` to rebuild the
[Euro GLB](public/catalogue/models/euro.glb) from [its profile](scripts/catalogue/euro.mts).
DOCX image 64 marks a missing patch of the bowl floor. The floor surrounds a
45 mm drain centred on the 455 × 415 × 140 mm casting. The drawing shows a
75 mm ring and a 35 mm tap opening. The corner radii, bowl depth and underside
are estimates. See the [photo comparison](docs/euro-comparison.webp).

### Lenz tabletop basin

Run `npm run catalogue:models -- --only lenz` to rebuild the
[Lenz GLB](public/catalogue/models/lenz.glb) from [its profile](scripts/catalogue/lenz.mts).
DOCX image 14 requests vertical sides on all four faces. This takes precedence
over the taper in the side drawing. The drawing supplies the 610 × 365 × 120 mm
dimensions, centred 45 mm drain and 75 mm recess. The white cover is a separate
`Waste_Cap` mesh. Its profile, the rim thickness, corner radii and underside
are estimates. See the [photo comparison](docs/lenz-comparison.webp).

For future replacements at the same path, update the cache key in `NormalizedModel.tsx`.
Replacing a file at its existing catalogue path requires no database import.

## Documentation

- [docs/PLANNING.md](docs/PLANNING.md) — architecture, data model, features, roadmap, conventions.
- [docs/SERVER.md](docs/SERVER.md) — deploying on the VPS next to the existing project
  (PM2, nginx, SSL, backups, updates).

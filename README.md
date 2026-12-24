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

### Gen-X tabletop basin

Run `npm run catalogue:models -- --only gen-x` to rebuild the
[Gen-X GLB](public/catalogue/models/gen-x.glb) from [its profile](scripts/catalogue/gen-x.mts).
Revision 2 follows the rim traced in DOCX image 16. It narrows the shoulders,
widens the bowl floor and slopes the ceramic into the drain. The uploaded
product photo and technical drawing show squarer corners than the factory basin.
The drawing supplies the 455 × 320 × 145 mm dimensions, 45 mm drain and
75 mm recess. The profile of the foot, bowl depth and rim thickness are
estimates. Hide the separate `Waste_Cap` mesh to compare the open drain
with the factory photo. See the [photo comparison](docs/gen-x-comparison.webp)
and [both revisions against the same rim trace](docs/gen-x-rim-comparison.webp).

### Mini Taj tabletop basin

Run `npm run catalogue:models -- --only mini-taj` to rebuild the
[Mini Taj GLB](public/catalogue/models/mini-taj.glb) from [its profile](scripts/catalogue/mini-taj.mts).
The drawing supplies the 500 × 360 × 145 mm dimensions, 45 mm opening and
75 mm recess. The installation photo guides the rim, walls and inner logo.
DOCX image 32 illustrates a shared drain issue on another basin. Hide
`Waste_Cap` to inspect the opening. Bowl depth, cover height and the
inset foot profile are estimates. See the [photo comparison](docs/mini-taj-comparison.webp)
and [outline comparison](docs/mini-taj-outline.webp).

### Swiften tabletop basin

Run `npm run catalogue:models -- --only swiften` to rebuild the
[Swiften GLB](public/catalogue/models/swiften.glb) from [its profile](scripts/catalogue/swiften.mts).
The drawing specifies 480 × 375 × 130 mm, a 35 mm tap hole, a 45 mm
drain and a 75 mm recess. The bowl extends on either side of the curved
tap ledge. The installation photo guides the wall taper and logo position.
Hide `Waste_Cap` to check the opening against the shared drain issue in DOCX
image 32. Hole positions, corner radii and bowl depth are estimates.
See the [photo comparison](docs/swiften-comparison.webp)
and [outline comparison](docs/swiften-outline.webp).

### Sweets tabletop basin

Run `npm run catalogue:models -- --only sweets` to rebuild the
[Sweets GLB](public/catalogue/models/sweets.glb) from [its profile](scripts/catalogue/sweets.mts).
The drawing gives the 405 × 305 × 130 mm dimensions and 35 mm tap hole.
The installation photo guides the rectangular tap block, side taper and
logo. It shows the drain closer to the centre than the drawing does, so
the model uses the photo position. The 45 mm drain, 55 mm recess, cover
and bowl depth are estimates. Hide `Waste_Cap` to inspect the opening
against the shared drain issue in DOCX image 32.
See the [photo comparison](docs/sweets-comparison.webp)
and [outline comparison](docs/sweets-outline.webp).

### Rado tabletop basin

Run `npm run catalogue:models -- --only rado` to rebuild the
[Rado GLB](public/catalogue/models/rado.glb) from [its profile](scripts/catalogue/rado.mts).
The drawing specifies 510 × 415 × 135 mm and places the 45 mm drain
and 75 mm recess 200 mm from the rear edge. Hide `Waste_Cap` to check the
opening against the shared drain example in DOCX image 32. The installation
photo shows the logo on the inner back wall and a shallower profile than
the drawing suggests. The model keeps the stated dimensions. The corner
radii, bowl depth, foot and cover shape are estimates.
See the [photo comparison](docs/rado-comparison.webp)
and [outline comparison](docs/rado-outline.webp).

### Rocket tabletop basin

Run `npm run catalogue:models -- --only rocket` to rebuild the
[Rocket GLB](public/catalogue/models/rocket.glb) from [its profile](scripts/catalogue/rocket.mts).
Both product images show the same view. With the previous width estimate
of 600 mm, the photo suggests a depth of 375 mm and height of 115 mm.
The 45 mm drain, 75 mm recess, underside and inside logo position are
also estimates. Hide `Waste_Cap` to inspect the opening alongside the
shared drain example in DOCX image 32.
See the [photo comparison](docs/rocket-comparison.webp)
and [outline comparison](docs/rocket-outline.webp).

### Joy tabletop basin

Run `npm run catalogue:models -- --only joy` to rebuild the
[Joy GLB](public/catalogue/models/joy.glb) from [its profile](scripts/catalogue/joy.mts).
The model retains the previous 500 × 380 × 145 mm estimate. Both product
uploads show the same angle. The rim, oval sides and wider base follow
the photo. The bowl depth, underside, 45 mm opening, 75 mm recess and
inside logo position are estimates. Hide `Waste_Cap` to inspect the opening
alongside the shared drain issue in DOCX image 32.
See the [photo comparison](docs/joy-comparison.webp)
and [outline comparison](docs/joy-outline.webp).

### Inox wall-mounted basin

Run `npm run catalogue:models -- --only inox` to rebuild the
[Inox GLB](public/catalogue/models/inox.glb) from [its profile](scripts/catalogue/inox.mts).
The [drawing](public/catalogue/products/inox/drawing.webp) gives a
435 × 320 × 140 mm body, a 27 mm tap hole, a 45 mm drain with a 75 mm
recess and rear fixing centres 170 mm apart. Hide `Waste_Cap` to see
the drain opening. Both product photos show the same angle. The bowl
depth, access recess, slot size and height, cover and logo placement
are estimates. The DOCX wall basin group shows a different front profile.
See the [photo comparison](docs/inox-comparison.webp)
and [outline comparison](docs/inox-outline.webp).

### Liza wall-mounted basin

Run `npm run catalogue:models -- --only liza` to rebuild the
[Liza GLB](public/catalogue/models/liza.glb) from [its profile](scripts/catalogue/liza.mts).
The GLB keeps the live catalogue size of 365 × 260 × 110 mm. The
[drawing](public/catalogue/products/liza/drawing.webp) labels the width
360 mm. Confirm the width before installation. The 35 mm tap opening,
45 mm drain, 75 mm recess and 130 mm rear fixing centres follow the drawing.
Hide `Waste_Cap` to inspect the drain. Both uploads show the same angle,
so the underside, slot size and height, bowl depth, cover and logo
placement are estimates. The DOCX wall basin group shows another profile.
Revision 2 narrows the bowl floor and brings the curved sides up to
the nearly vertical wall below the tap shelf. See the
[inner bowl close-up](docs/liza-inner-bowl.webp),
[photo comparison](docs/liza-comparison.webp) and
[outline comparison](docs/liza-outline.webp).

### Mega wall-mounted basin

Run `npm run catalogue:models -- --only mega` to rebuild the
[Mega GLB](public/catalogue/models/mega.glb) from [its profile](scripts/catalogue/mega.mts).
The [drawing](public/catalogue/products/mega/drawing.webp) specifies a
460 × 370 × 170 mm body, a 35 mm tap opening, a 45 mm drain, a 75 mm
recess and 130 mm between the rear fixing centres. Hide `Waste_Cap` to
compare the open drain with the [factory photos](docs/mega-factory.webp).
The rear slots look farther apart in DOCX 63. The model uses the drawing's
spacing. The slot sizes, small rear port, underside, bowl depth and cover
are estimates. See the [product photos](docs/mega-comparison.webp) and
[profile comparison](docs/mega-outline.webp).

### Spicy wall-mounted basin

Run `npm run catalogue:models -- --only spicy` to rebuild the
[Spicy GLB](public/catalogue/models/spicy.glb) from [its profile](scripts/catalogue/spicy.mts).
The [drawing](public/catalogue/products/spicy/drawing.webp) specifies a
400 × 320 × 145 mm body, a 35 mm tap opening, a 45 mm drain, a 75 mm
recess and 130 mm between the fixing centres. Hide `Waste_Cap` to inspect
the drain. The product photos show the same angle. The bowl depth,
drain position, cover, slot dimensions and underside are estimates.
Compare the [product photos](docs/spicy-comparison.webp),
[inner curve](docs/spicy-inner-bowl.webp) and [outer profile](docs/spicy-outline.webp).

### Stefin wall-mounted basin

Run `npm run catalogue:models -- --only stefin` to rebuild the
[Stefin GLB](public/catalogue/models/stefin.glb) from [its profile](scripts/catalogue/stefin.mts).
The [drawing](public/catalogue/products/stefin/drawing.webp) gives a
460 × 310 × 200 mm body, a 45 mm drain, a 75 mm recess and 130 mm between
the mounting slots. The wall mixer leaves the rear ledge unbroken. Hide
`Waste_Cap` to see the drain. The [product photos](docs/stefin-comparison.webp)
show one angle, so the bowl depth, underside, slot size and height, drain
position and cover size are estimates. Compare the [oval opening](docs/stefin-inner-bowl.webp)
and [bowed rim](docs/stefin-outline.webp) with the photo outlines.

For future replacements at the same path, update the cache key in `NormalizedModel.tsx`.
Replacing a file at its existing catalogue path requires no database import.

## Documentation

- [docs/PLANNING.md](docs/PLANNING.md) — architecture, data model, features, roadmap, conventions.
- [docs/SERVER.md](docs/SERVER.md) — deploying on the VPS next to the existing project
  (PM2, nginx, SSL, backups, updates).

# One-piece closets · Design review

**3 models revised · 2 retained · 5 visual decisions pending**

The image numbers here refer to the embedded files in `ONE PIECE .docx`. The document gives no product names. The factory and catalogue photographs identify four models. Image 2 is provisionally assigned to Arbo based on the rounded nose and its position between Skoda and Niyon.

## Exported models

From left to right, the columns show **Selon, Skoda, Arbo, Niyon and Sonet**. The lower row shows the marked profile for each model. Open the [full comparison](one-piece-views.webp) to inspect the edges.

![Five GLBs in three-quarter view above side, side, top, front and side views respectively](one-piece-views.webp)

| Model | DOCX images | Design review | Reference |
| --- | --- | --- | --- |
| 33 · [Selon](../public/catalogue/models/selon.glb) | 10, 4 | Deepened the cistern from 165 to 172 mm and moved the upper end of the side rib back into the support. The cap follows the tank face. | [Drawing](../public/catalogue/products/selon/drawing.webp) |
| 34 · [Skoda](../public/catalogue/models/skoda.glb) | 5, 7 | Retained the existing full-height front wall, recessed cap and shallow curve from the upright foot to the rim. | [Drawing](../public/catalogue/products/skoda/drawing.webp) |
| 35 · [Arbo](../public/catalogue/models/arbo.glb) | 2 | Retained the rounded ceramic nose and matching seat and cover. The top view shows the curve across the centre. | [Product](../public/catalogue/products/arbo/cover.webp) |
| 36 · [Niyon](../public/catalogue/models/niyon.glb) | 8, 3, 1 | Narrowed the transition into the rear support and straightened the slopes between the pedestal and square apron. | [Product](../public/catalogue/products/niyon/cover.webp) |
| 37 · [Sonet](../public/catalogue/models/sonet.glb) | 6, 9 | Sharpened only the rear step. Kept the rounded front, foot profile, seat and tank from the current catalogue version. | [Product](../public/catalogue/products/sonet/cover.webp) |

## Compare the marked areas

Select a thumbnail to open the original image. For Niyon, use the front markup as well as the side view.

| Model and detail | Marked view | Product reference |
| --- | --- | --- |
| **Selon**<br>Tank depth and rear blend<br>[Drawing](../public/catalogue/products/selon/drawing.webp) · [GLB](../public/catalogue/models/selon.glb) | [![Selon markup](one-piece-references/image10.png)](one-piece-references/image10.png) | [![Selon reference](one-piece-references/image4.jpg)](one-piece-references/image4.jpg)<br>Word image 4 |
| **Skoda**<br>Cap seam and front curve<br>[Drawing](../public/catalogue/products/skoda/drawing.webp) · [GLB](../public/catalogue/models/skoda.glb) | [![Skoda markup](one-piece-references/image5.png)](one-piece-references/image5.png) | [![Skoda reference](one-piece-references/image7.jpg)](one-piece-references/image7.jpg)<br>Word image 7 |
| **Arbo (provisional)**<br>Round nose<br>[Drawing](../public/catalogue/products/arbo/drawing.webp) · [GLB](../public/catalogue/models/arbo.glb) | [![Arbo (provisional) markup](one-piece-references/image2.png)](one-piece-references/image2.png) | [![Arbo (provisional) reference](../public/catalogue/products/arbo/cover.webp)](../public/catalogue/products/arbo/cover.webp)<br>Catalogue cover |
| **Niyon**<br>Rear step and shoulders<br>[Drawing](../public/catalogue/products/niyon/drawing.webp) · [GLB](../public/catalogue/models/niyon.glb) | [![Niyon markup](one-piece-references/image3.png)](one-piece-references/image3.png)<br>[Front markup · image 1](one-piece-references/image1.png) | [![Niyon reference](one-piece-references/image8.png)](one-piece-references/image8.png)<br>Word image 8 |
| **Sonet**<br>Rear edge<br>[Drawing](../public/catalogue/products/sonet/drawing.webp) · [GLB](../public/catalogue/models/sonet.glb) | [![Sonet markup](one-piece-references/image6.png)](one-piece-references/image6.png) | [![Sonet reference](one-piece-references/image9.jpg)](one-piece-references/image9.jpg)<br>Word image 9 |

**Archive check** · Reviewed all 25 PNGs in `PRODUCT.rar`. Its one-piece product images show Onix, Opal and Opera. `ONE PIECE FITTING.png` shows internal fittings. None of these images identifies the five models above or establishes Selon’s tank depth.

## Visual sign-off

Check each item after the corresponding view is approved. The final note says the earlier model was acceptable but does not identify a model or version. It follows the Sonet images.

- [ ] **Selon** · Compare the tank thickness and rear blend with photo 4. The 172 mm depth is an estimate because the note gives no previous measurement.
- [ ] **Skoda** · Compare the cap seam and front curve with images 5 and 7. The seam should stop behind the upright tank face.
- [ ] **Arbo** · Confirm image 2 belongs to Arbo and compare the closed cover with the red arc from above.
- [ ] **Niyon** · Check the straight shoulders from the front and the crisp return below the tank from both sides.
- [ ] **Sonet** · Compare the rear edge with image 9 and confirm the limited change satisfies the last note.

## Technical checks

- [x] Compare the rendered GLBs with the ten images in document order.
- [x] Check tank and cap alignment, both rear steps, the shoulder slopes and the rounded nose.
- [x] Run `npm run catalogue:check` for dimensions, openings, outlet positions, fixing centres and lid clearance.

The [catalogue checklist](glb-review-checklist.md#one-piece-closets) records the full dimensions and earlier references.

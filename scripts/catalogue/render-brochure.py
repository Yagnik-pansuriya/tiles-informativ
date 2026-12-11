# Renders every brochure page to PNG at 300 dpi (input for build-images.mts).
#   pip install pymupdf
#   python scripts/catalogue/render-brochure.py "Selloza Brochure.pdf" brochure-pages
import sys
from pathlib import Path

import pymupdf

pdf, out = sys.argv[1], Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for i, page in enumerate(pymupdf.open(pdf)):
    page.get_pixmap(dpi=300, colorspace=pymupdf.csRGB).save(out / f"p{i + 1:02d}.png")
    print("page", i + 1)

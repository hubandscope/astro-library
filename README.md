# Astro Library

A personal library for astrophotos, filed against 14,508 objects in 16 deep-sky catalogues:
Messier, Caldwell, NGC, IC, Sharpless, Barnard, van den Bergh, Lynds dark and bright,
Collinder, Melotte, Arp, Hickson, RCW, Trumpler and Stock.

Live at https://www.astrolibrary.co.uk/ (astrolibrary.app forwards there).

- Each visitor's images are stored in their own browser (IndexedDB). Nothing is uploaded. Use Back up to keep a copy.
- `data/objects.json` is built by `tools/build_catalog.py` from Stellarium's deep-sky catalogue (`nebulae/default/catalog.txt` and `names.dat`).
- Reference pictures: DSS2 colour via the CDS hips2fits service.
- `build.py` makes a single-file copy in `dist/` for offline use.

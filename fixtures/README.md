# Test fixtures

Synthetic Zoom Workplace–style floor plans used as golden test inputs for the importer. **No real floor plan, real room name, or real layout appears in this folder, and none may ever be added** (see `docs/12-real-plan-validation.md`).

The notation copies the confirmed real conventions in `docs/04-notation-reference.md`. The layouts are invented.

## Extraction suite

`suite/` holds the human's synthetic floor-plan extraction suite: ten invented plans (`inputs/*.png`), their scoring data (`expected/*.json`), the scoring rules (`fixture-guide.md`) and the notation notes they follow. `test/importer/suite.test.ts` scores the importer on them (SCR-024).

## Contents

| Path | What it is |
|---|---|
| `source/notation_sheet.svg` | Catalog of every notation element (walls, doors, all badge glyphs, overlays, restricted border, text styles, stairs, structural marks). |
| `source/floor1.svg` | Invented floor with corridor, 6 rooms, green bookable room, raspberry bookable sub-area, restricted room, legend key, stairs (up), elevator, column, shaft, dashed divider, entry door. |
| `source/floor2.svg` | Invented floor with the **same stairs and elevator positions** as floor 1, an L-shaped bookable room, double door, leafless opening, touching badges, badge over a wall, hoteling workstations, printer, mail, food, restricted room. |
| `png/*.png` | Anti-aliased raster renders. **These are the pipeline inputs.** |
| `png/*.webp` | The same renders saved as WebP quality 80, to mimic real screenshot compression. Tests must pass on both. |
| `truth/*.truth.json` | Expected extraction results in PNG pixel coordinates. |

## Render settings

| Fixture | Zoom | Offset (px) | PNG size | Pixels per foot |
|---|---|---|---|---|
| floor1 | 1.00 | (0, 0) | 720 × 510 | 8.0 |
| floor2 | 1.15 | (40, 25), plus 30 × 20 right/bottom padding | 898 × 632 | 9.2 |
| notation_sheet | 1.00 | (0, 0) | 1400 × 980 | 8.0 |

Floor 2 is deliberately rendered at a different zoom and offset, simulating two screenshots taken at different zoom levels. Its truth file contains `alignmentToFloor1` for the floor-alignment test.

Scale is fixed by construction: a single door is a 24 SVG-unit opening with a 24-unit diagonal leaf, defined as 36 inches. So 8 px/ft at zoom 1.0.

## Truth file contents

- `walls[]`: centerline segments (`exterior`, `interior`, `detail`) with stroke width
- `doors[]`: `single`/`double`, gap endpoints, center, width, wall angle, swing direction, leaf hinge and tip, `leadsOutside`
- `openings[]`: leafless gaps
- `badges[]`: glyph type, center, disk diameter, disk color
- `rooms[]`: label, label position, bookable, overlay, caption, restricted, sublabel, contained POIs. `labelAt` is the **horizontal center of the label on its text baseline**, not the center of the text box: a crop centered on `labelAt` would cut the text in half, so OCR crops extend upward from it.
- `bookableAreas[]`, `restricted[]`, `legendSwatches[]`, `nonWalls[]`, `obstacles[]`, `connectors[]`
- `scale`, `alignmentToFloor1`

## Presets derived from the fixtures

`npm run presets` (`tools/make-presets.mjs`) turns `truth/floor1.truth.json` and `truth/floor2.truth.json` into the test buildings `preset-demo-office`, `preset-floor-1` and `preset-floor-2`, plus the generated `preset-loop-office` (all in `fixtures/buildings/`; not scenarios, no longer bundled in the game; doc 03 §9). When a truth file changes, regenerate the presets; CI fails if they are out of date (`--check`).

## Matching tolerances (used by the golden tests)

| Item | Pass condition |
|---|---|
| Badge | Center within 3 px; glyph type exact; disk color exact. Recall ≥ 95 %, no false badges. |
| Door | Center within 6 px; width within ±20 %; kind exact; swing side correct. Recall ≥ 90 %; precision ≥ 90 %. |
| Opening | Center within 6 px. |
| Wall | ≥ 90 % of truth wall length lies within 3 px of an extracted wall; ≤ 5 % of extracted wall length is farther than 3 px from any truth wall or obstacle. Dashed dividers and `detail` lines must not become walls. |
| Restricted area | Extracted polygon IoU ≥ 0.9 with truth bbox. Legend swatch must be excluded. |
| Bookable area | IoU ≥ 0.85; overlay color correct; caption OCR exact after normalization (ellipsis allowed). |
| Room | Every truth room found as exactly one room containing `labelAt`; label OCR exact; restricted and bookable flags correct. |
| Scale | Estimated pixels per foot within ±5 %. |
| Floor alignment | Recovered scale within ±2 %; translation within 4 px. |
| Connectors | Stairs and elevator suggested on both floors and linked by the auto-suggest. |

## Regenerating

1. Edit the SVG in `source/`.
2. Render: `rsvg-convert` (or Chrome headless) with the settings above; WebP via any encoder at quality 80.
3. Run `node tools/make-fixture-truth.mjs` from the package root. Hand-authored expectations (rooms, obstacles, connectors) live in the `ANNOTATIONS` table in that script and must be updated with the SVG.

## Adding a fixture from a real-plan failure

When the validation loop (`docs/12-real-plan-validation.md`) finds a failure on a real plan, reproduce it as a new **invented** SVG here, add its annotations and truth, and add it to the golden test list. The failure becomes a permanent regression test.

# 05 — Importer Pipeline

The importer turns one floor plan screenshot into a `FloorDraft` (the editable precursor of a `FloorSpec`). It is a sequence of **pure, deterministic stages**. Each stage takes typed inputs and the `ImporterConfig`, and returns typed outputs plus diagnostics. Stages never touch the DOM. The runner executes them in the importer worker and streams progress.

Read `04-notation-reference.md` first. Every threshold below is a **default** in `ImporterConfig` (§10), overridable through `ImportProfile.overrides`, and MUST be tuned against the golden fixtures rather than hard-coded.

## 0. Stage overview

| # | Stage | Input | Output |
|---|---|---|---|
| S0 | Normalize | Image file, crop | `RasterRGBA`, hash |
| S1 | Classify colors | `RasterRGBA`, profile layers | `ClassMap` (per-pixel color class) |
| S2 | Badges | `ClassMap`, raster, icon library | `Badge[]`, badge mask |
| S3 | Overlays and restricted areas | `ClassMap`, badge mask | `OverlayRegion[]`, `RestrictedRegion[]`, legend swatches |
| S4 | Text regions | `ClassMap`, masks, overlays | `TextRegion[]`, OCR crops, text mask |
| S5 | Ink structures | `ClassMap`, masks | `WallSegment[]`, `LeafCandidate[]`, `Obstacle[]`, non-walls |
| S6 | Doors | walls, leaves, masks | `DoorDraft[]`, updated walls |
| S7 | Scale | doors, profile door width | `ScaleEstimate` |
| S8 | Occupancy and outside | walls, doors, restricted, scale | `PixelGrid`, outside mask, `leadsOutside` flags |
| S9 | Rooms | grid, overlays, restricted, badges, text | `RoomDraft[]` with type suggestions |
| S10 | OCR | crops (via `TextRecognizerPort`, outside the worker) | `OcrResult[]` |
| S11 | Assemble | all of the above | `FloorDraft`, connector candidates, `DiagnosticsReport` |

```ts
/** A pure pipeline stage. */
export interface Stage<I, O> {
  readonly id: StageId;                       // 's00-normalize' …
  run(input: I, config: ImporterConfig, ctx: StageContext): Result<O, ImportError>;
}

/** Shared per-run context: progress reporting and diagnostics collection. */
export interface StageContext {
  progress(fraction: number, message?: string): void;
  warn(code: WarningCode, message: string, at?: Vec2Px): void;
  debugLayer(name: string, layer: DebugLayer): void;   // collected for the diagnostic overlay
  readonly signal: AbortSignal;
}
```

The runner records each stage's duration. Stages are individually re-runnable: the editor re-runs from S5 onward when the user edits masks, or from S7 onward when the door width changes.

## S0 — Normalize

1. Decode the input with browser APIs (`createImageBitmap` → `OffscreenCanvas` → `ImageData`) in the worker. In Node tests, use `pngjs`/`sharp`.
2. Reject images larger than 8,000 px per side or 40 MP (`IMP_E_TOO_LARGE`).
3. Apply the optional user crop (`RectPx`).
4. Compute `sha256` of the original file bytes (Web Crypto) as `imageHash`.
5. No resampling by default (`upscaleBelowWidthPx = 0`). If configured, upscale 2× with bilinear filtering when the width is below the threshold.

## S1 — Classify colors

Convert each pixel to CIELAB (D65), using a precomputed 32×32×32 lookup table over quantized sRGB for speed. Assign exactly one **color class**, testing in this priority order:

| Class | Rule (defaults) |
|---|---|
| `WHITE` | L* ≥ 93 and chroma ≤ 6 |
| `INK` | L* ≤ `inkMaxL` = 46 (catches pure black, gray stair treads at L* ≈ 42.4, plus ink tinted under overlays, e.g. `#266734`). **Exception:** a dark pixel with chroma ≥ 40 whose nearest red sample is a `restricted` sample is `CRIMSON`, not `INK` (WebP compression darkens the restricted border below the ink threshold). Dark raspberry overlay edges stay `INK`; S5 removes them as overlay edge strokes. |
| `CRIMSON` | ΔE2000 ≤ 14 to any `restricted` sample (default `#DF0029`) |
| `RASPBERRY` | ΔE2000 ≤ 14 to any `overlayRaspberry` sample (`#DC3363`, `#CC043C`) |
| `PURPLE` | ΔE2000 ≤ 14 to any `badgePurple` sample (`#A375CB`, `#9869C2`) |
| `GREEN` | ΔE2000 ≤ 14 to any `overlayGreen` or `badgeGreen` sample (`#599B67`, `#4E8F5D`, `#599A69`, `#3D864E`) |
| `GRAY` | ΔE2000 ≤ 6 to any `baseGray` sample (`#C4C6C8`) |
| `OTHER` | Everything else (anti-aliasing blends, unknown colors) |

Notes:
- **Green badges and green overlays have nearly identical color.** S1 does not separate them; S2 (shape) does.
- When a pixel is within tolerance of both CRIMSON and RASPBERRY, pick the smaller ΔE; S3 resolves the rest by shape.
- Output: `ClassMap` (`Uint8Array`, one byte per pixel), plus a debug layer.

## S2 — Badges

1. For `PURPLE` and `GREEN` separately, label 8-connected components. Before measuring, **fill holes** (the white glyph and rim pixels enclosed by the component).
2. A component is a **single badge** if:
   - its bbox side is within `[badgeMinDiameterPx = 16, badgeMaxDiameterPx = 48]`,
   - its bbox aspect ratio is within `[0.8, 1.25]`, and
   - its fill ratio (filled area / (π · r²), with r = mean bbox side / 2) is ≥ 0.85.
3. **Touching or overlapping badges:** for components larger than one badge with fill ratio < 0.85, compute the distance transform of the filled component. Take local maxima with value within ±25 % of the expected radius (the median radius of the single badges on this image, or 15 px if none). Accept each maximum as a badge center if the circle of that radius is ≥ 85 % covered by the component.
4. GREEN components larger than `badgeMaxDiameterPx` are **not** badges. They are left for S3 (overlays).
5. **Glyph classification:**
   - Take the white pixels inside radius `0.8 r` of the center; resample to a 24×24 binary bitmap (nearest-neighbor on a supersampled grid).
   - Compare against every `IconTemplate` using IoU of the white bits. Try ±1 px shifts and scale factors {0.9, 1.0, 1.1}; keep the best.
   - Accept the best kind if IoU ≥ `glyphMinScore = 0.55` and it beats the second-best kind by ≥ `glyphMinMargin = 0.05`. Otherwise use `kind = 'unknown'` and emit warning `W003`.
   - The disk color is reported (`purple`/`green`) but **does not decide the kind**. A green disk with the desk glyph is a `workstation`.
6. **Badge mask:** a filled circle of radius `r + badgeRimPx` (default 6) around every badge. Later stages treat masked pixels as *unknown*, not as free space.

Output: `Badge { center, radius, disk, kind, score }[]`, sorted by (y, x).

## S3 — Overlays and restricted areas

### Overlays (bookable areas)
1. Take `GREEN` ∪ `RASPBERRY` pixels outside the badge mask.
2. Morphologically **close** each color separately (disk radius 3) to absorb captions, pictograms and tinted ink.
3. Keep components with area ≥ `overlayMinAreaPx = 400`.
4. Trace the outer contour, simplify (Ramer–Douglas–Peucker, ε = 1.5 px), and make it counter-clockwise.
5. `statusAtCapture`: green → `available`, raspberry → `booked`.

### Restricted areas
1. Take `CRIMSON` pixels; label components.
2. Compute the **stroke width** of each component: 2 × the median distance-transform value on its skeleton. Keep components with stroke width ≥ `restrictedMinStrokePx = 4`. This rejects thin raspberry overlay edges.
3. Reject components whose enclosed interior is mostly `RASPBERRY` (> 50 %). Those are overlay edges.
4. Fill the component's holes. The restricted polygon is the outer contour inset by half the stroke width (the stroke centerline), simplified with ε = 1.5 px.
5. **Legend swatch exclusion:** reject a closed crimson square if its side is ≤ `legendMaxSidePx = 30` **and** a text region (S4) starts within 2× its side to the right on the same baseline. Record it in `legendSwatches` for diagnostics.

## S4 — Text regions

### Base text (dark)
1. Candidates: `INK` components outside the badge mask whose bbox height is in `[textMinHeightPx = 5, textMaxHeightPx = 20]`, bbox width ≤ 2 × `textMaxHeightPx`, and stroke width ≤ 3 px. Exclude components that are part of a long structure: a component whose bbox's longest side exceeds 3 × `textMaxHeightPx` is never text.
2. Group characters into words: same line if vertical center offset < 0.4 × median height; same word if horizontal gap < 0.6 × median height. Group words into lines with the same rules at 1.2 × height spacing.
3. A line becomes a `TextRegion` (style `base`) with a bbox padded by 2 px.
4. Characters touching walls cannot be separated and are lost. That is acceptable; the user labels the room manually.

### Overlay text (white)
1. Candidates: `WHITE` components **inside overlay polygons**, outside the badge mask, with the same size rules.
2. Group as above → `TextRegion` (style `overlay`).
3. The white furniture pictogram above a caption is also a white cluster. Classify a cluster as `pictogram` (not text) if its bbox is roughly square (aspect 0.7–1.4), it has a single line, and it sits above another overlay text line within 1.5 × its height. Pictograms are not sent to OCR.

### OCR crops
For each `TextRegion`, cut a grayscale crop from the **source raster**. Invert it for `overlay` style so text is dark. Upscale 3× (bicubic), apply Otsu binarization, and pad 8 px of white. Crops are transferable `Uint8ClampedArray`s.

### Text mask
The union of all text bboxes (padded by 1 px). It is removed from ink in S5.

## S5 — Ink structures

1. **Ink mask** = `INK` pixels − text mask − badge mask. Remove components with area < `minInkComponentPx = 12` (dots, specks).
2. **Dashed lines:** components with longest side ≤ `dashMaxLenPx = 10` that form a collinear chain of ≥ 4 elements (angle tolerance 5°, spacing coefficient of variation < 0.3) are removed and recorded as `nonWalls` (`dashed-divider`).
3. **Skeletonize** the ink mask (Zhang–Suen thinning). Build a skeleton graph: nodes at endpoints (degree 1) and junctions (degree ≥ 3), edges as pixel paths.
4. **Fit segments:** simplify each edge path with RDP (ε = 1.5 px) into straight segments. For curves, keep the polyline; every piece is a segment. Assign each segment a **thickness** = 2 × the median distance-transform value along it.
5. **Obstacles and non-walls**, in this order:
   - **Stair treads:** a group of ≥ `stairMinTreads = 4` near-parallel segments (angle difference ≤ 10°), lengths within ±25 % of each other, with regular spacing (CV < 0.3, spacing ≤ `stairMaxSpacingPx = 12`). Group bbox (plus enclosing frame segments within 3 px) → obstacle `stair-treads`. Remove all segments inside it. Also handle fanned treads: allow up to 25° spread if the treads' extensions converge.
   - **Shafts:** a closed rectangular loop (4 segments) containing both diagonals → obstacle `shaft`. Remove the diagonals. Keep the loop as obstacle outline, not as walls.
   - **Columns:** closed loops with bbox side ≤ `columnMaxSidePx = 14` → obstacle `column`.
   - **Detail contours:** segments with thickness < `detailMaxThicknessPx = 1.6` that run parallel (≤ 5°) within 10 px of a thicker segment for ≥ 80 % of their length → `nonWalls` (`detail`).
6. **Door-leaf candidates:** segments that
   - have length in `[leafMinPx = 10, leafMaxPx = 70]`,
   - make an angle of 25°–65° with the nearest wall segment they touch, and
   - have one endpoint within `leafAttachTolPx = 4` of a wall endpoint (or inside the badge mask, which gives lower confidence).

   They are moved to `LeafCandidate[]`, not walls.
7. **Walls:** all remaining segments with length ≥ `minWallLenPx = 6`.
   - Merge collinear segments (angle ≤ 3°, lateral offset ≤ 2 px) whose gap is ≤ `mergeGapPx = 3`.
   - **Snap** near-axis-aligned segments (within 2°) to exact horizontal or vertical.
   - **Badge bridging:** for each badge mask, find wall endpoints within 2 px of the mask boundary. Pair endpoints on opposite sides that are collinear (angle ≤ 5°, lateral offset ≤ 3 px) and join them through the mask. Mark the bridged wall's confidence × 0.8. Unpaired endpoints inside masks are reported (`W007`).
   - `kind = 'exterior'` if thickness ≥ `exteriorMinThicknessPx = 4`. S8 refines this: walls adjacent to the outside region are exterior.

## S6 — Doors

1. **Free endpoints:** wall endpoints that touch no other wall segment (degree 1 in the merged wall graph).
2. **Gap candidates:** pairs of free endpoints that
   - are collinear (wall directions within 8°, lateral offset ≤ 3 px),
   - face each other,
   - are separated by a distance in `[gapMinPx = 12, gapMaxPx = 90]`, and
   - have no ink on the straight line between them (sampling the ink mask, leaves excluded).

   Each endpoint pairs with at most one partner; take the closest valid partner (stable ordering).
3. **Classification:**
   - **Single door:** exactly one leaf candidate attached at one gap end. The leaf's length is 0.7–1.3 × the gap width, and it lies on one side of the wall. `hinge` = the attached end; `swingSide` = sign of the cross product of wall direction and (leaf tip − hinge).
   - **Double door:** two leaves attached at both ends, on the same side, each 0.35–0.65 × the gap width, tips converging.
   - **Opening:** no leaf. Confidence 0.6. Openings wider than `openingMaxDoorWidths = 2.5` × the median single-door width are still recorded (corridor openings).
4. **Leaves without gaps:** a leaf candidate attached to a wall with no gap on either side is converted back to a wall segment (it was a diagonal wall end).
5. **Confidence** = mean of: collinearity score, leaf angle closeness to 45°, leaf/gap length ratio closeness to the expected value, and badge-mask penalty (0.8 if any part was masked).
6. Output `DoorDraft` with `hostWallIds` (the two walls whose endpoints formed the gap).

## S7 — Scale

1. Samples: single doors with confidence ≥ 0.7. Sample value = mean(leaf length, gap width) in px.
2. `m` = median of the samples; IQR = interquartile range.
3. `metersPerPixel = profile.doorWidthM / m` (default door width 0.9144 m).
4. `confidence = clamp(1 − (IQR / m) / 0.4, 0, 1) × min(1, n / 5)`.
5. If n < 3, cap confidence at 0.3 and emit `W001`. The wizard then requires the user to confirm or override the scale.
6. Methods `reference` (two points plus a distance) and `manual` (a number) are applied by the editor and bypass this stage.

## S8 — Occupancy and outside

Works at image resolution (1 cell = 1 px).

1. Start with all cells free. Rasterize walls as thick lines (thickness = max(measured, 2 px)). Rasterize restricted polygons' outlines at their stroke width.
2. **Close doors** for segmentation: draw a line across each door gap, the width of the thinner host wall.
3. Mark badge-mask cells as *unknown*: treated as free for flood fill, but never as a boundary.
4. **Outside:** flood-fill (4-connected) from all image-border cells across free cells → `outside` mask.
5. **Leak check:** if the inside area (cells not outside and not wall) is < 15 % of the walls' bbox area, the exterior is leaking through an undetected gap. Emit `W002` with the narrowest exterior gaps as suggested points.
6. `leadsOutside = true` for doors whose closing line touches the outside mask.
7. Walls adjacent to the outside mask for ≥ 50 % of their length become `exterior`.

## S9 — Rooms

1. Label 4-connected components of free cells that are not outside (doors still closed). Merge components separated only by badge-mask cells.
2. Discard components smaller than `minRoomAreaM2 = 1.0` (converted with the S7 scale). Attach them to the neighbor sharing the longest boundary, or drop them if none.
3. Trace each component's outer boundary (marching squares), simplify (RDP ε = 1.5 px), and make it CCW → room polygon.
4. **Attributes:**
   - `restricted` if the room's representative point lies inside a restricted polygon, or IoU ≥ 0.6.
   - `bookable` if an overlay covers ≥ 60 % of the room area. An overlay covering < 60 % becomes a `BookableAreaSpec` attached to the room (e.g., a hoteling area inside an open room).
   - POIs: badges whose center lies inside the polygon. Badges whose center lies on a wall are assigned to the nearest room by boundary distance.
5. **Type suggestion** (first match wins; always user-editable):

| Condition | Type |
|---|---|
| Caption/label matches `/CONF|CONFERENCE|HUDDLE|MEETING|BOARD/i` | `conference` |
| Bookable and contains ≥ 1 `workstation` badge, or caption matches `/HOTEL|DESK/i` | `hoteling` |
| Bookable | `conference` |
| Contains a `restroom` badge | `restroom` |
| Contains `food` or `appliance` | `kitchen` |
| Contains `printer` | `copy` |
| Contains `mail` | `mail` |
| Text matches `/\bIT\b|SERVER|SRV/i` | `it` |
| Contains a `stair-treads` obstacle covering ≥ 30 % of the area | `stair` |
| ≥ 2 `workstation` badges | `open-work` |
| ≥ 3 doors and elongation (perimeter² / (4π · area)) > 3 | `corridor` |
| Area < 20 m² | `office` |
| Otherwise | `unknown` |

## S10 — OCR (outside the worker)

The `ImportService` (editor) sends crops to `TextRecognizerPort`:

- Mode: single line (Tesseract PSM 7), language `eng` (fast model), character whitelist from the profile (default `0-9A-Z-()…. `).
- **Normalization:** trim; uppercase; collapse spaces; replace `...` with `…`. If the raw text does **not** match a label pattern but becomes a match after substituting look-alike characters in digit positions (`O→0, I→1, L→1, S→5, B→8, Z→2`), use the substituted text and lower confidence by 0.1.
- Tag `pattern`: `room-number`, `prefixed-number`, `word`, `area` (`/\d+\s?(SF|SQ ?FT)/`) or `other`.
- If the recognizer is unavailable (spike SP-1 fallback), all texts get `text = ""` and the wizard asks for labels.

## S11 — Assemble

1. Attach texts to rooms. Room `label` = the base text matching a room-number pattern with the highest OCR confidence inside the room (ties: nearest to the room's pole of inaccessibility). Room `name` = the overlay caption if present, else a base `word` text inside the room.
2. Generate stable IDs (§2 of doc 03).
3. **Connector candidates:**
   - Each `stairs-up`/`stairs-down` badge → a stairs candidate at the badge center. If a `stair-treads` obstacle is within 3 badge diameters, attach it.
   - Each `elevator` badge → an elevator candidate.
   - A `stair-treads` obstacle with no nearby stairs badge → a stairs candidate at the obstacle centroid (confidence 0.5).
4. Produce the `DiagnosticsReport` and the overlay layers.

## Diagnostics (FR-IMP-15)

**Overlay image** (PNG, same size as the source, drawn over a 40 %-faded copy of the source):

| Element | Drawing |
|---|---|
| Walls | Red lines (exterior thicker) |
| Doors | Green gap line, orange leaf, arrow for swing side |
| Openings | Dashed green line |
| Badges | Blue circle and a kind abbreviation |
| Unknown badges | Magenta circle and "?" |
| Text | Cyan box and OCR text |
| Rooms | Semi-transparent fill per room (distinct hues), with label |
| Restricted | Hatched crimson |
| Bookable | Green or raspberry outline |
| Obstacles | Gray hatch |
| Non-walls | Gray dotted line |
| Warnings | Yellow triangle at the location, with code |

**Report** (JSON): image size and hash, stage timings, element counts, mean confidence per element type, scale estimate, and warnings.

| Code | Meaning |
|---|---|
| W001 | Too few doors for a reliable scale |
| W002 | Outside region leaks into the building |
| W003 | Badge with unknown glyph |
| W004 | Room without a label |
| W005 | Bookable area overlaps a restricted area |
| W006 | Large ink component not classified (possible missed structure) |
| W007 | Wall endpoint hidden by a badge could not be bridged |
| W008 | Door without a host wall pair (low confidence) |

## 10. `ImporterConfig` defaults

| Key | Default | Stage |
|---|---|---|
| `maxSidePx`, `maxMegapixels` | 8000, 40 | S0 |
| `upscaleBelowWidthPx` | 0 (off) | S0 |
| `whiteMinL`, `whiteMaxChroma` | 93, 6 | S1 |
| `inkMaxL` | 46 | S1 |
| `colorMaxDeltaE` | 14 | S1 |
| `grayMaxDeltaE` | 6 | S1 |
| `badgeMinDiameterPx`, `badgeMaxDiameterPx` | 16, 48 | S2 |
| `badgeMinFillRatio` | 0.85 | S2 |
| `badgeRimPx` | 6 | S2 |
| `glyphMinScore`, `glyphMinMargin` | 0.55, 0.05 | S2 |
| `overlayCloseRadiusPx` | 3 | S3 |
| `overlayMinAreaPx` | 400 | S3 |
| `restrictedMinStrokePx` | 4 | S3 |
| `legendMaxSidePx` | 30 | S3 |
| `textMinHeightPx`, `textMaxHeightPx` | 5, 20 | S4 |
| `ocrUpscale` | 3 | S4 |
| `minInkComponentPx` | 12 | S5 |
| `dashMaxLenPx` | 10 | S5 |
| `rdpEpsilonPx` | 1.5 | S5, S9 |
| `stairMinTreads`, `stairMaxSpacingPx` | 4, 12 | S5 |
| `columnMaxSidePx` | 14 | S5 |
| `detailMaxThicknessPx` | 1.6 | S5 |
| `leafMinPx`, `leafMaxPx`, `leafAttachTolPx` | 10, 70, 4 | S5 |
| `minWallLenPx`, `mergeGapPx` | 6, 3 | S5 |
| `exteriorMinThicknessPx` | 4 | S5 |
| `gapMinPx`, `gapMaxPx` | 12, 90 | S6 |
| `openingMaxDoorWidths` | 2.5 | S6 |
| `scaleMinSamples` | 3 | S7 |
| `leakMinInsideRatio` | 0.15 | S8 |
| `minRoomAreaM2` | 1.0 | S9 |
| `bookableRoomCoverage` | 0.6 | S9 |

## 11. Testing requirements

- **Stage unit tests:** each stage has tests on small synthetic rasters drawn by a test helper (`test/helpers/raster.ts`: anti-aliased lines with thickness, filled and stroked circles, rectangles, text stand-ins). At minimum:
  - S1: each reference color maps to its class (dark overlay edge samples classify as `INK`, dark restricted samples as `CRIMSON`); anti-aliased edges never become the wrong semantic class.
  - S2: single, touching and wall-overlapping badges; glyph classification for all glyphs in the notation sheet; green badge vs. green overlay.
  - S3: restricted outline vs. raspberry overlay edge; legend swatch exclusion.
  - S5: dashed line rejection; stairs; column; shaft; badge bridging.
  - S6: single (four orientations × two swing sides), double, opening, diagonal wall end that is not a door.
  - S7: correct scale from 5 doors; low confidence from 2 doors.
  - S8: leak detection with a missing exterior door.
  - S9: L-shaped room; sub-area overlay; restricted room.
- **Golden tests:** run S0–S9 and S11 (OCR stubbed with truth text) on `fixtures/png/*.png` **and** `*.webp`; compare with `fixtures/truth/*.truth.json` using the tolerances in `fixtures/README.md`.
- **OCR test** (optional in CI, required locally): real Tesseract on fixture crops; ≥ 90 % of room labels exact.
- **Determinism test:** run twice and compare outputs byte for byte.
- **Performance test:** a synthetic 1,600 × 1,100 floor (fixture tiled 2 × 2) completes S0–S9 in < 5 s in Node on the CI runner.

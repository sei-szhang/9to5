# 04 — Floor Plan Notation Reference

This is the confirmed visual vocabulary of the source screenshots (Zoom Workplace floor maps). It was produced by an approved internal AI analyzing real plans; the user then verified the key points. **No real layout information is recorded here.** The fixtures in `fixtures/` reproduce these conventions.

Status legend: ✅ confirmed by the user · 🔎 reported by the analysis, not yet confirmed (treat as likely; keep configurable).

## 1. Image

| Property | Value | Status |
|---|---|---|
| Format | Screenshots, typically WebP; also PNG/JPEG | 🔎 |
| Size | About 1,350–1,620 px wide × 900–1,100 px high | 🔎 |
| Background | White `#FFFFFF` | 🔎 |
| Style | Flat, vector-like, anti-aliased edges, no shadows; compression fringes visible under magnification | 🔎 |
| Scale | No scale bar, dimensions, or compass. Zoom level varies between screenshots. | 🔎 |

## 2. Walls

| Property | Value | Status |
|---|---|---|
| Color | **Pure black** `#000000` (anti-aliased edges) | ✅ |
| Interior wall | Single stroke, about 2–3 px | 🔎 |
| Exterior wall | Heavier stroke, about 5–7 px; sometimes a second thinner parallel contour, or lighter strokes | 🔎 |
| Junctions | Clean square or angled corners; T-junctions merge; curved outlines exist | 🔎 |
| Under overlays | Black ink under a translucent overlay is tinted (e.g., `#266734` under green, `#AF0336` under raspberry) | 🔎 |

## 3. Doors

| Property | Value | Status |
|---|---|---|
| Single door | A **gap in the wall** with a **straight diagonal leaf** line attached at one end of the gap (about 45°), drawn with the same weight as interior walls | ✅ |
| Swing arc | **None.** No quarter-circle arcs are drawn. | ✅ |
| Double door | Two opposing diagonal leaves forming a shallow V or two slashes | 🔎 |
| Opening | Gap with no leaf | 🔎 |
| Leaf length | ≈ door width (used for scale estimation) | Design assumption |

## 4. Badges (icons)

Badges are **white glyphs on a colored circular disk with a white rim**. Glyph type, not disk color, determines meaning.

| Property | Value | Status |
|---|---|---|
| Disk color (amenities) | Lavender purple `#A375CB` (over white); `#9869C2` (over gray) | ✅ purple |
| Disk color (workstation) | Green `#599A69` when the hoteling desk is open; color may differ when booked | ✅ |
| Disk diameter | About 22–38 px, varies with zoom | 🔎 |
| White rim | About 2–6 px; may merge between adjacent badges | 🔎 |
| Overlap | Badges are drawn over walls, door leaves, text and each other | 🔎 |

| Glyph | Meaning → `PoiKind` | Status |
|---|---|---|
| Round head, triangular skirt | Restroom → `restroom` | 🔎 |
| Round head, straight body | Restroom → `restroom` | 🔎 |
| Square cabin with person and up/down triangles | Elevator → `elevator` | 🔎 |
| Two stacked up chevrons | Level change up → `stairs-up` | 🔎 |
| Two stacked down chevrons | Level change down → `stairs-down` | 🔎 |
| Arrow entering open rectangle | Exit / entry → `exit` | 🔎 |
| Printer body with paper | Printer / copier → `printer` | 🔎 |
| Three chasing arrows | Recycling → `recycling` | 🔎 |
| Envelope | Mail → `mail` | 🔎 |
| Teardrop | Drinking water → `water` | 🔎 |
| Tall two-compartment rectangle | Appliance (refrigerator) → `appliance` | 🔎 |
| Armchair | Seating → `seating` | 🔎 |
| Burger and cup | Food service → `food` | 🔎 |
| Shield with star | Security → `security` (decor only) | 🔎 |
| "i" in circle | Information → `information` | 🔎 |
| ID card | Credential → `credential` (decor only) | 🔎 |
| Arch with dots and pointer | Uncertain → `service` | 🔎 |
| Two lines with broken centerline | Uncertain → `path` | 🔎 |
| Triangle with "!" | Warning → `warning` | 🔎 |
| Bicycle | Cycling → `bicycle` | 🔎 |
| Desk with drawer pedestal, **green disk** | **Hoteling desk** → `workstation` | ✅ |

## 5. Overlays (bookable spaces)

| Property | Value | Status |
|---|---|---|
| Meaning | Bookable resources: **conference rooms or hoteling spaces** | ✅ |
| Green | **Available** at screenshot time; fill `#599B67` (over white), `#4E8F5D` (over gray); ~80 % opacity | ✅ meaning |
| Raspberry | **Booked** at screenshot time; fill `#DC3363`; ~80 % opacity | ✅ meaning |
| Edge | Darker stroke of the same hue, about 2–4 px (`#3D864E`, `#AF0336`) | 🔎 |
| Content | White furniture pictogram (no badge), white caption (9–12 px), sometimes wrapped or truncated with "…" | 🔎 |
| Rule | Color is **booking status, not room type**. Both colors mean "bookable". | ✅ |

## 6. Restricted areas

| Property | Value | Status |
|---|---|---|
| Stroke | Vivid crimson `#DF0029`, about 6–7 px, continuous, square stepped corners; can follow curves | ✅ red border |
| Interior | Not filled; base colors visible | 🔎 |
| Legend | A small hollow crimson square next to text (e.g., "Restricted") | 🔎 |
| Confusion risk | Raspberry overlay edges are a similar hue. Distinguish by stroke width, fill, and the legend swatch. | 🔎 |

## 7. Base fills

| Fill | Value | Meaning | Status |
|---|---|---|---|
| White | `#FFFFFF` | Canvas and unshaded areas | 🔎 |
| Cool gray | `#C4C6C8` ± 2 | Base shading for parts of the drawing; **its edges are not walls** unless black ink is present | 🔎 |

## 8. Text

| Kind | Appearance | Status |
|---|---|---|
| Base labels | Black/near-black sans serif, regular; identifiers ~9–13 px ink height, descriptive ~13–17 px, sublabels ~6–9 px; horizontal | 🔎 |
| Overlay captions | White, regular to medium, ~9–12 px; may wrap or end with "…" | 🔎 |
| Patterns | Four digits optionally followed by a letter; uppercase letter + three digits (+ optional letter); prefix token + alphanumeric; short abbreviations; words; parenthesized phrase; small number with unit | 🔎 |

Default OCR label patterns (configurable in the profile):

```
^\d{3,4}[A-Z]?$            room number, e.g. 4102, 4102A
^[A-Z]\d{3}[A-Z]?$         prefixed number, e.g. A102
^[A-Z]{1,3}[- ]?\d{1,4}[A-Z]?$  prefixed code
```

## 9. Other markings

| Marking | Appearance | Treatment |
|---|---|---|
| Stairs | Closely spaced parallel black treads in an outline; may have a direction bar or arrow; curved runs fan out | Obstacle `stair-treads`; stairs connector candidate |
| Columns | Small hollow squares attached to walls | Obstacle `column` |
| Shafts | Framed rectangle with an X | Obstacle `shaft` |
| Dashed lines | Evenly spaced short black dashes | **Not walls**; ignore |
| Thin contours | Thin continuous outlines parallel to exterior walls | Detail; not separate walls |
| Fixtures | Simple black outlines | Obstacle `fixture` if closed and small; otherwise ignore |
| Dots | Isolated small dots | Ignore |
| App UI | No search bars, zoom buttons or pins in screenshots | Optional crop step exists anyway |

## 10. Extraction challenges (summary)

1. Badge rims hide walls and door leaves. Mask badges first, then bridge walls through the masked area.
2. Door leaves, diagonal wall ends and stair marks are similar black strokes. A door requires **gap + attached leaf**.
3. Stairs, parallel contours and small squares pass the same dark-pixel threshold as walls. Use repetition, spacing and closed-contour tests.
4. Gray fill edges and overlay edges are not walls.
5. White overlay captions and tinted base labels can overlap. Separate them by color before OCR.
6. Raspberry vs. crimson: use stroke width and fill, not hue alone.
7. Scale, anti-aliasing and compression vary. Use tolerances and multi-scale matching.

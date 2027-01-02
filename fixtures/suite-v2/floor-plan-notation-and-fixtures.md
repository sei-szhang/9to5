# Floor plan notation and extraction fixtures

**Contents:** [1. IMAGE](#1-image) · [2. WALLS](#2-walls) · [3. DOORS](#3-doors) ·
[4. ICONS](#4-icons) · [5. HIGHLIGHTED AREAS](#5-highlighted-areas) ·
[6. RESTRICTED / SPECIAL BORDERS](#6-restricted--special-borders) · [7. TEXT](#7-text) ·
[8. OTHER MARKINGS](#8-other-markings) · [9. EXTRACTION CHALLENGES](#9-extraction-challenges) ·
[10. COLOR TABLE](#10-color-table) · [notation_sheet.svg](#notation_sheetsvg) ·
[mini_floor.svg](#mini_floorsvg) · [Rendering assumptions](#rendering-assumptions) ·
[Floor-level acceptance criteria](#floor-level-acceptance-criteria)

## 1. IMAGE

Use native raster pixels for measurements. A white canvas, flat fills, crisp stroke centers, anti-aliased diagonals and white badge rims form the base style. Fixtures may have different canvas dimensions.

## 2. WALLS

Use straight strokes for ordinary wall runs. Model sloped facades with straight segments, changes of direction with corners, and localized curved features with a single smooth arc. Repeated undulations along a wall are outside the fixture vocabulary.

| Mark | Appearance |
|---|---|
| Interior wall | Solid black, usually a single stroke about **2–3 px** wide. |
| Exterior wall | Often a heavier solid black stroke, about **5–7 px**. A second, thinner parallel stroke sometimes creates a narrow white or gray band. Some exterior outlines use lighter strokes close to interior weight. |
| Corners and junctions | Strokes meet cleanly at square or angled corners. T-junctions generally merge into continuous black ink. Curved outlines use smooth, continuous strokes. Small hollow squares or rectangular projections can touch the line and thicken a junction. |

## 3. DOORS

A typical doorway is a **break in a wall with a short, straight black diagonal extending from one end**. The diagonal represents an open leaf and is approximately as heavy as an interior wall. In the paired-leaf convention, two opposing diagonals form a shallow V or a pair of separated slashes. Some openings have only a gap. Leaf strokes under a colored overlay take on the overlay tint.

Single and paired arc-free leaves are the default. The synthetic symbol catalog also exercises optional gray swing arcs. Parallel contours and dashed partitions have separate meanings.

**Corridor doors.** A door across a passage links the circulation section on each side. Record both endpoints as circulation spaces and preserve the usable opening in 3D. The sections count toward circulation totals. Two opposing leaves between the same jambs count as one door. Distinct jamb pairs between the same spaces remain separate openings.

## 4. ICONS

Except where specified, each glyph below is **white on a purple circular badge**. Sizes are approximate diameters of the *colored disk*. A white rim can add about **2–6 px per side** and is easiest to see against gray or black. The same symbol may appear at multiple sizes. Badges can cover wall strokes, door marks, text, and parts of neighboring badges. Dark print can also show through the colored disk. Overlap is a rendering behavior shared across the symbol set.

| Apparent meaning | Distinguishing glyph | Native size |
|---|---|---|
| Restroom, skirted figure | Round head, triangular skirt, straight legs | 22–38 px |
| Restroom, straight figure | Round head, narrow upright body and legs | 22–38 px |
| Elevator | Square cabin frame containing a person and stacked up/down triangles | 22–38 px |
| Door or exit direction | Right-pointing arrow entering an open-sided rectangular frame | 22–38 px |
| Up direction or level change | Two stacked upward chevrons, without a surrounding glyph frame | 36–38 px |
| Down direction or level change | Two stacked downward chevrons | 36–38 px |
| Printer or copier | Paper above a horizontal printer body, with a small output tray below | 22–38 px |
| Recycling | Three bent arrows chasing each other around a triangular opening | 22–38 px |
| Mail | Outlined envelope with diagonal flap lines | 22–38 px |
| Water | Outlined teardrop with a short curved highlight inside | 22–38 px |
| Appliance, possibly refrigerator | Tall outlined rectangle divided into two compartments, each with a short handle-like mark | 22–38 px |
| Seating | Upholstered armchair silhouette with rectangular back, arms, and seat | 36–38 px |
| Food service | Domed food or burger shape beside a cup with a straw | 36–38 px |
| Security | Outlined shield with a central star | 36–38 px |
| Information | Lowercase information symbol inside a thin circular outline | 30–32 px |
| Identification or credential | Clipped rectangular card with a portrait dot and short horizontal strokes | 30–32 px |
| Service marker, meaning uncertain | Rounded arch with dots and a pointer-like central mark, plus a short horizontal foot | 30–32 px |
| Road or path marker, meaning uncertain | Two solid vertical lines flanking a broken centerline, with a small plus sign | 30–38 px |
| Warning | Outlined triangle containing an exclamation mark | 24–26 px |
| Bicycle or cycling | Rider above two outlined wheels | 22–24 px |
| Workstation | White desk outline with a drawer pedestal on a **green disk**, edged in white | 36–38 px |
| Highlighted-space marker | White front-facing furniture pictogram with a framed center, dot, and chair-like side strokes. Printed directly on the colored fill **without a circular badge**. Can overlap underlying dark text. | About 10–25 px across the glyph |

**Bathroom ownership.** Either restroom pictogram classifies the entire containing room as a bathroom. Resolve its owner using the enclosure containing the badge center. Multiple bathroom pictograms in the same enclosure share one bathroom ID. An adjacent space keeps its own type. The isolated glyphs on the notation sheet are legend examples; on the mini-floor, the bathroom badge belongs to room 102.

## 5. HIGHLIGHTED AREAS

| Fill | Apparent use | Opacity and edge |
|---|---|---|
| White | Canvas and unshaded plan areas | Flat, opaque-looking white. White alone does not distinguish drawing interior from blank canvas. |
| Cool light gray | Base shading for portions of the drawing | Flat, opaque-looking fill. An edge can coincide with a black wall or transition directly to white without a stroke. |
| Muted green | Workplace resource overlay, including bookable or shared workspace markings | Translucent, with a narrow darker green edge, typically about 2–4 px where distinguishable. Underlying letters and linework remain visible. The lighter and darker green flat samples are consistent with roughly 80% opacity over white and gray, respectively. |
| Raspberry pink | A second visual state for highlighted workplace resources, carrying the same white furniture pictogram and caption treatment | Translucent, with a darker raspberry edge of roughly 2–4 px. Base text and geometry show through. Use an explicit legend to assign occupancy status. |

The green and raspberry treatments both occur with workspace-style captions. Assigning availability, occupancy, or a particular meeting-space function from hue alone would require a separate key.

## 6. RESTRICTED / SPECIAL BORDERS

The restricted-area symbol is a **continuous, vivid crimson stroke about 6–7 px wide**. It has square stepped corners and can also follow a curve. The enclosed base colors remain visible. A hollow square swatch in the same crimson and line weight identifies the convention in the legend. A white badge rim can visually interrupt the stroke. The thinner dark green and raspberry edges belong to filled overlays. Fine black dashes also appear in the base drawing.

## 7. TEXT

- **Base type.** Black or near-black sans serif, generally regular weight. Typical identifiers have roughly **9–13 px of visible ink height**, larger descriptive text about **13–17 px**, and fine sublabels about **6–9 px**. Some small text looks heavier after rasterization.
- **Orientation and background.** All clearly readable labels run horizontally, including those alongside sloped linework. Base labels sit on white or gray and can remain visible through colored fills. Overlay captions are white, generally regular to medium weight, around **9–12 px of visible ink height**. They can wrap into short centered lines or end in an ellipsis.
- **Label patterns.** Numeric forms include four digits alone or followed by a letter. Prefixed forms include an uppercase letter plus three digits with an optional letter suffix, or a separate uppercase prefix followed by a numeric or alphanumeric token. Other forms include a short abbreviation, one or more words, a parenthesized phrase, and a smaller numeric sublabel with a unit suffix.

## 8. OTHER MARKINGS

| Marking | Visual convention |
|---|---|
| Legend | A hollow colored square paired with short horizontal text. The symbol catalog defines the fixture pictograms. |
| Stairs and hatching | Narrow, closely spaced parallel black tread lines bounded by an outline. A transverse bar or small directional mark can cross them. On curved runs the short strokes fan slightly and resemble hatching. |
| Structural and shaft symbols | Small hollow squares and rectangles, sometimes attached to wall ink. Larger framed rectangles can contain a diagonal X. |
| Other linework | Short runs of evenly spaced black dashes, thin continuous outlines, parallel contours, and occasional small dots. |
| Furniture and workpoints | The green desk badge, white furniture pictogram, purple seating glyph, and a few simple black fixture-like outlines are visible. Desk and seating icons are point annotations. |
| Reference and app graphics | The parser inputs omit application chrome. Circular badges and resource captions are part of the drawing. |

## 9. EXTRACTION CHALLENGES

| Visual ambiguity | Implication for extraction |
|---|---|
| White badge rims obscure linework, and adjacent badges can share a white silhouette. | Mask the colored disks **and their rims** before interpreting wall gaps. Treat geometry under a badge as unknown. |
| Door leaves, diagonal wall ends, and stair direction marks have similar black strokes. | Recognize a door from the combination of a wall opening and an attached leaf. A lone diagonal or gap is weak evidence. |
| Stairs, narrow parallel outlines, and touching hollow squares survive the same dark-pixel threshold as walls. | Use repetition, spacing, and closed contours alongside stroke width. |
| Gray fill can end without black ink. Colored overlays can tint black ink or trace it with a second edge. | Keep fill boundaries and architectural strokes in separate masks. A color transition alone is insufficient wall evidence. |
| A white overlay caption and a tinted base label can occupy the same pixels. | Separate light overlay lettering from dark base lettering before OCR. Preserve truncation where an ellipsis is visible. |
| Raspberry fill edges and crimson boundary strokes both fall in a broad red hue range. | Combine color with **stroke width, interior fill, and the hollow legend swatch** to distinguish the two marks. |
| Pixel scale, anti-aliasing, WebP fringes, and background-dependent tint vary. | Use color tolerances and several symbol scales. Exact RGB matches and a single badge diameter will miss valid marks. |

## 10. COLOR TABLE

The fixture palette defines color families and representative composites. Edge pixels form a continuum of intermediate shades.

| Color | Representative hex | Meaning |
|---|---|---|
| White | `#FFFFFF` | Canvas, unshaded areas, icon glyphs, badge rims, overlay captions |
| Black | `#000000` | Walls, door leaves, base type, structural marks, stair lines, dashes |
| Cool gray | `#C4C6C8`, `#C3C5C7`, `#C5C4C7` | Base fill scenarios |
| Lavender purple | `#A375CB` | Typical amenity or direction badge on a light background |
| Darker lavender | `#9869C2` | Typical badge appearance over gray |
| Muted green | `#599B67` | Light-background resource fill |
| Muted green, disk scenario | `#599A69` | Representative workstation badge pixel |
| Deeper green | `#4E8F5D` | Resource fill as rendered on a darker base |
| Dark green | `#3D864E` to `#266734` | Representative overlay edges and green-tinted dark linework |
| Raspberry | `#DC3363` | Pink resource fill |
| Dark raspberry | `#CC043C`, `#AF0336` | Representative pink overlay edge and dark-line composites |
| Crimson | `#DF0029` | Restricted-area outline and its hollow legend swatch |

---

# Synthetic SVG fixtures

## notation_sheet.svg

```svg
<?xml version='1.0' encoding='UTF-8'?>
<!-- Scale: 1 SVG unit = 1 native raster pixel at declared size. Pixels per foot unknown. Synthetic single-door radius = 24 px, implying a 24 px opening; paired leaves use 18 px each. Arcs span 45 degrees to preserve the diagonal leaf. -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" id="notation-sheet" class="notation-fixture" version="1.1" width="1400" height="980" viewBox="0 0 1400 980">
  <defs id="notation-definitions" class="definitions">
    <style id="notation-styles" class="styles" type="text/css">
  .wall,.door-leaf,.door-arc,.detail,.tread,.wall-exterior,.partition-dashed,.border-restricted {fill:none;stroke:#000000;stroke-linejoin:miter;stroke-linecap:butt}
  .wall,.door-leaf {stroke-width:2.4}
  .wall-exterior {stroke-width:6}
  .door-arc {stroke-width:1;stroke:#666666}
  .tread,.detail {stroke-width:1.2}
  .partition-dashed {stroke-width:2;stroke-dasharray:6 5}
  .border-restricted {stroke:#DF0029;stroke-width:6.5}
  .base-gray {fill:#C4C6C8}
  .base-white,.badge-rim {fill:#FFFFFF}
  .fill-meeting {fill:#308241;fill-opacity:.8;stroke:#3D864E;stroke-width:2.5}
  .fill-resource-pink {fill:#D3003C;fill-opacity:.8;stroke:#AF0336;stroke-width:2.5}
  .badge-purple {fill:#8C52BE;fill-opacity:.8}
  .badge-green {fill:#599A69}
  .glyph-line {fill:none;stroke:#FFFFFF;stroke-width:1.9;stroke-linejoin:round;stroke-linecap:round}
  .glyph-solid {fill:#FFFFFF;stroke:none}
  text {font-family:sans-serif;font-weight:normal;text-anchor:middle;fill:#000000}
  .label-room {font-size:14px}
  .label-description {font-size:18px}
  .label-fine {font-size:10px}
  .label-overlay {fill:#FFFFFF;font-size:12px}
  .sample-caption {fill:#686868;font-size:11px}
</style>
    <g id="symbol-bathroom-skirt" class="icon icon-bathroom-skirt">
      <g id="bathroom-skirt-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="bathroom-skirt-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="bathroom-skirt-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="bathroom-skirt-silhouette" class="glyph-solid" d="M-2 -4L2 -4 6 3H2V9H-2V3H-6Z"/>
        <circle id="bathroom-skirt-dot-1" class="glyph-solid" cx="0" cy="-8" r="2.3"/>
      </g>
    </g>
    <g id="symbol-bathroom-straight" class="icon icon-bathroom-straight">
      <g id="bathroom-straight-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="bathroom-straight-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="bathroom-straight-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="bathroom-straight-silhouette" class="glyph-solid" d="M-3.6 -4Q0 -6 3.6 -4L3 2 2 3 1.6 9H-1.6L-2 3-3 2Z"/>
        <circle id="bathroom-straight-dot-1" class="glyph-solid" cx="0" cy="-8" r="2.3"/>
      </g>
    </g>
    <g id="symbol-elevator" class="icon icon-elevator">
      <g id="elevator-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="elevator-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="elevator-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="elevator-outline" class="glyph-line" d="M-9 -9H9V9H-9Z"/>
        <path id="elevator-silhouette" class="glyph-solid" d="M-6 -2H-2L-2.6 5H-5.4ZM1 -2L4 -6 7 -2ZM1 1H7L4 5Z"/>
        <circle id="elevator-dot-1" class="glyph-solid" cx="-4" cy="-5" r="1.6"/>
      </g>
    </g>
    <g id="symbol-exit" class="icon icon-exit">
      <g id="exit-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="exit-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="exit-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="exit-outline" class="glyph-line" d="M-8 -3V-8H9V8H-8V4M-11 0H4M0 -4L4 0 0 4"/>
      </g>
    </g>
    <g id="symbol-stairs-up" class="icon icon-stairs-up">
      <g id="stairs-up-drawing" class="icon-drawing" transform="scale(1.02778)">
        <circle id="stairs-up-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="stairs-up-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="stairs-up-outline" class="glyph-line" d="M-6 1L0 -5 6 1M-6 7L0 1 6 7"/>
      </g>
    </g>
    <g id="symbol-stairs-down" class="icon icon-stairs-down">
      <g id="stairs-down-drawing" class="icon-drawing" transform="scale(1.02778)">
        <circle id="stairs-down-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="stairs-down-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="stairs-down-outline" class="glyph-line" d="M-6 -7L0 -1 6 -7M-6 -1L0 5 6 -1"/>
      </g>
    </g>
    <g id="symbol-printer" class="icon icon-printer">
      <g id="printer-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="printer-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="printer-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="printer-outline" class="glyph-line" d="M-6 -4V-9H6V-4M-6 4H-10V-3H10V4H6M-6 1H6V8H-6ZM6 -1H7"/>
      </g>
    </g>
    <g id="symbol-recycling" class="icon icon-recycling">
      <g id="recycling-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="recycling-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="recycling-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="recycling-silhouette" class="glyph-solid" d="M-8 -4L-4 -10Q-3 -11-1 -10L2 -5 4 -6 2 -1 -4 -2 -2 -3 -4 -7 -6 -3ZM6 -6L11 2Q12 4 10 5L5 7 6 9 1 7 1 1 3 3 7 2 4 -3ZM4 10H-5Q-8 10-8 8V4L-10 5 -8 0 -3 2 -5 3 -5 7H3Z"/>
      </g>
    </g>
    <g id="symbol-mail" class="icon icon-mail">
      <g id="mail-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="mail-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="mail-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="mail-outline" class="glyph-line" d="M-10 -7H10V7H-10ZM-9 -6L0 0 9 -6"/>
      </g>
    </g>
    <g id="symbol-water" class="icon icon-water">
      <g id="water-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="water-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="water-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="water-outline" class="glyph-line" d="M0 -10C-2 -7-8 -2-8 3A8 8 0 0 0 8 3C8 -2 3 -7 0 -10ZM-4 3Q-4 7 0 7"/>
      </g>
    </g>
    <g id="symbol-appliance" class="icon icon-appliance">
      <g id="appliance-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="appliance-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="appliance-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="appliance-outline" class="glyph-line" d="M-7 -10H7V10H-7ZM-7 -2H7M-4 -7V-5M-4 1V5"/>
      </g>
    </g>
    <g id="symbol-seating" class="icon icon-seating">
      <g id="seating-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="seating-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="seating-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="seating-outline" class="glyph-line" d="M-8 -1V-7Q-8 -9-5 -9H5Q8 -9 8 -6V-1M-7 -3H-10V5Q-10 7-7 7H7Q10 7 10 5V-3H7V1H-7ZM-6 7V9M6 7V9"/>
      </g>
    </g>
    <g id="symbol-food" class="icon icon-food">
      <g id="food-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="food-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="food-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="food-outline" class="glyph-line" d="M-12 0Q-6 -8 0 0ZM-12 3H0M-11 6H0M-1 -6H10L8 9H2M5 -6V-11H8"/>
      </g>
    </g>
    <g id="symbol-security" class="icon icon-security">
      <g id="security-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="security-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="security-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="security-outline" class="glyph-line" d="M0 -10L9 -7V0Q9 6 0 11Q-9 7-9 0V-7Z"/>
        <path id="security-silhouette" class="glyph-solid" d="M0 -6L1.5 -2 6 -2 2.5 1 4 5 0 2.5 -4 5 -2.5 1 -6 -2 -1.5 -2Z"/>
      </g>
    </g>
    <g id="symbol-information" class="icon icon-information">
      <g id="information-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="information-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="information-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="information-outline" class="glyph-line" d="M0 -10A10 10 0 1 1 -.01 -10ZM0 -1V5"/>
        <circle id="information-dot-1" class="glyph-solid" cx="0" cy="-5" r="1.2"/>
      </g>
    </g>
    <g id="symbol-credential" class="icon icon-credential">
      <g id="credential-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="credential-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="credential-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="credential-outline" class="glyph-line" d="M-3 -6H-10V8H10V-6H3M-2 -10H2V-4H-2ZM2 -1H7M2 3H6M-7 5Q-5 1-3 5"/>
        <circle id="credential-dot-1" class="glyph-solid" cx="-5" cy="-1" r="1.6"/>
      </g>
    </g>
    <g id="symbol-service" class="icon icon-service">
      <g id="service-drawing" class="icon-drawing" transform="scale(0.88889)">
        <circle id="service-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="service-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="service-outline" class="glyph-line" d="M-9 5V0A9 9 0 0 1 9 0V8H1M0 0L4 -4"/>
        <circle id="service-dot-1" class="glyph-solid" cx="-5" cy="-4" r="1"/>
        <circle id="service-dot-2" class="glyph-solid" cx="0" cy="-6" r="1"/>
        <circle id="service-dot-3" class="glyph-solid" cx="5" cy="-4" r="1"/>
        <circle id="service-dot-4" class="glyph-solid" cx="0" cy="0" r="1.6"/>
      </g>
    </g>
    <g id="symbol-road" class="icon icon-road">
      <g id="road-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="road-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="road-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="road-outline" class="glyph-line" d="M-8 -9V9M0 -9V-5M0 -2V2M0 5V9M8 -9V1M7 3V10M3.5 6.5H10.5"/>
      </g>
    </g>
    <g id="symbol-warning" class="icon icon-warning">
      <g id="warning-drawing" class="icon-drawing" transform="scale(0.69444)">
        <circle id="warning-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="warning-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="warning-outline" class="glyph-line" d="M0 -12L12 10H-12ZM0 -4V2"/>
        <circle id="warning-dot-1" class="glyph-solid" cx="0" cy="6" r="1.1"/>
      </g>
    </g>
    <g id="symbol-bicycle" class="icon icon-bicycle">
      <g id="bicycle-drawing" class="icon-drawing" transform="scale(0.63889)">
        <circle id="bicycle-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="bicycle-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="bicycle-outline" class="glyph-line" d="M-8 0A6 6 0 1 1-8 12A6 6 0 1 1-8 0ZM9 0A6 6 0 1 1 9 12A6 6 0 1 1 9 0ZM-8 6L-2 -4 4 -5 9 6M-2 -4L3 1 -1 6M1 -7L4 -3H8"/>
        <circle id="bicycle-dot-1" class="glyph-solid" cx="3" cy="-10" r="2"/>
      </g>
    </g>
    <g id="symbol-workstation" class="icon icon-workstation">
      <g id="workstation-drawing" class="icon-drawing" transform="scale(1.02778)">
        <circle id="workstation-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="workstation-disk" class="badge-green" cx="0" cy="0" r="18"/>
        <path id="workstation-outline" class="glyph-line" d="M-11 9V-8H11V-4H-11M2 -4V8H11V-4M2 2H11M7 -1H8M7 5H8"/>
      </g>
    </g>
    <g id="symbol-resource" class="icon icon-resource">
      <g id="resource-drawing" class="icon-drawing" transform="scale(0.61111)">
        <path id="resource-outline" class="glyph-line" d="M-8 1V-7Q-8 -9-6 -9H6Q8 -9 8 -7V1ZM-9 3H9M-11 -1L-9 4-11 8M11 -1L9 4 11 8M-5 3V8M5 3V8M-3 -1Q0 -5 3 -1"/>
        <circle id="resource-dot-1" class="glyph-solid" cx="0" cy="-5" r="1.3"/>
      </g>
    </g>
    <g id="swing" class="door">
      <path id="swing-arc" class="door-arc" d="M24 0A24 24 0 0 0 16.971 -16.971"/>
      <path id="swing-leaf" class="door-leaf" d="M0 0L16.971 -16.971"/>
    </g>
    <g id="paired-swing" class="door">
      <path id="paired-swing-arc" class="door-arc" d="M18 0A18 18 0 0 0 12.728 -12.728"/>
      <path id="paired-swing-leaf" class="door-leaf" d="M0 0L12.728 -12.728"/>
    </g>
    <g id="double-door" class="door door-double">
      <use id="paired-left" class="door-half" x="0" y="0" xlink:href="#paired-swing"/>
      <use id="paired-right" class="door-half" x="0" y="0" transform="translate(36 0) scale(-1 1)" xlink:href="#paired-swing"/>
    </g>
    <g id="tread-set" class="stairs">
      <rect id="tread-frame" class="wall" x="-30" y="-15" width="60" height="30"/>
      <path id="parallel-treads" class="tread" d="M-25 -15V15 M-20 -15V15 M-15 -15V15 M-10 -15V15 M-5 -15V15 M0 -15V15 M5 -15V15 M10 -15V15 M15 -15V15 M20 -15V15 M25 -15V15"/>
      <path id="stair-midline" class="detail" d="M-30 0H23M16 -4L23 0 16 4"/>
    </g>
  </defs>
  <rect id="canvas" class="base-white" x="0" y="0" width="1400" height="980"/>
  <g id="sample-straight" class="catalog-cell" transform="translate(100 47)">
    <text id="caption-straight" class="sample-caption" x="0" y="64">Interior wall</text>
    <g id="art-straight" class="specimen">
      <path id="straight-stroke" class="wall" d="M-45 0H45"/>
    </g>
  </g>
  <g id="sample-corner" class="catalog-cell" transform="translate(300 47)">
    <text id="caption-corner" class="sample-caption" x="0" y="64">Wall corner</text>
    <g id="art-corner" class="specimen">
      <path id="corner-stroke" class="wall" d="M-32 16V-13H32"/>
    </g>
  </g>
  <g id="sample-tee" class="catalog-cell" transform="translate(500 47)">
    <text id="caption-tee" class="sample-caption" x="0" y="64">T-junction</text>
    <g id="art-tee" class="specimen">
      <path id="tee-stroke" class="wall" d="M-44 -9H44M0 -9V20"/>
    </g>
  </g>
  <g id="sample-outside" class="catalog-cell" transform="translate(700 47)">
    <text id="caption-outside" class="sample-caption" x="0" y="64">Exterior wall</text>
    <g id="art-outside" class="specimen">
      <path id="outside-stroke" class="wall-exterior" d="M-45 0H45"/>
    </g>
  </g>
  <g id="sample-parallel" class="catalog-cell" transform="translate(900 47)">
    <text id="caption-parallel" class="sample-caption" x="0" y="64">Exterior + inner contour</text>
    <g id="art-parallel" class="specimen">
      <path id="parallel-stroke" class="wall-exterior" d="M-45 -5H45"/>
      <path id="parallel-inner" class="wall" d="M-45 3H45"/>
    </g>
  </g>
  <g id="sample-curved" class="catalog-cell" transform="translate(1100 47)">
    <text id="caption-curved" class="sample-caption" x="0" y="64">Curved outline</text>
    <g id="art-curved" class="specimen">
      <path id="curved-stroke" class="wall-exterior" d="M-43 12Q-12 -20 43 -10"/>
    </g>
  </g>
  <g id="sample-gap" class="catalog-cell" transform="translate(1300 47)">
    <text id="caption-gap" class="sample-caption" x="0" y="64">Opening without leaf</text>
    <g id="art-gap" class="specimen">
      <path id="gap-stroke" class="wall" d="M-44 0H-12M12 0H44"/>
    </g>
  </g>
  <g id="sample-swing-north" class="catalog-cell" transform="translate(100 169)">
    <text id="caption-swing-north" class="sample-caption" x="0" y="64">Door swing · north</text>
    <g id="art-swing-north" class="specimen">
      <g id="north-jambs-and-leaf" class="door-example" transform="rotate(0)">
        <path id="north-jambs" class="wall" d="M-31 0H-12M12 0H31"/>
        <use id="north-swing" class="door" x="-12" y="0" xlink:href="#swing"/>
      </g>
    </g>
  </g>
  <g id="sample-swing-east" class="catalog-cell" transform="translate(300 169)">
    <text id="caption-swing-east" class="sample-caption" x="0" y="64">Door swing · east</text>
    <g id="art-swing-east" class="specimen">
      <g id="east-jambs-and-leaf" class="door-example" transform="rotate(90)">
        <path id="east-jambs" class="wall" d="M-31 0H-12M12 0H31"/>
        <use id="east-swing" class="door" x="-12" y="0" xlink:href="#swing"/>
      </g>
    </g>
  </g>
  <g id="sample-swing-south" class="catalog-cell" transform="translate(500 169)">
    <text id="caption-swing-south" class="sample-caption" x="0" y="64">Door swing · south</text>
    <g id="art-swing-south" class="specimen">
      <g id="south-jambs-and-leaf" class="door-example" transform="rotate(180)">
        <path id="south-jambs" class="wall" d="M-31 0H-12M12 0H31"/>
        <use id="south-swing" class="door" x="-12" y="0" xlink:href="#swing"/>
      </g>
    </g>
  </g>
  <g id="sample-swing-west" class="catalog-cell" transform="translate(700 169)">
    <text id="caption-swing-west" class="sample-caption" x="0" y="64">Door swing · west</text>
    <g id="art-swing-west" class="specimen">
      <g id="west-jambs-and-leaf" class="door-example" transform="rotate(270)">
        <path id="west-jambs" class="wall" d="M-31 0H-12M12 0H31"/>
        <use id="west-swing" class="door" x="-12" y="0" xlink:href="#swing"/>
      </g>
    </g>
  </g>
  <g id="sample-double" class="catalog-cell" transform="translate(900 169)">
    <text id="caption-double" class="sample-caption" x="0" y="64">Paired door with test arcs</text>
    <g id="art-double" class="specimen">
      <path id="double-jambs" class="wall" d="M-47 0H-18M18 0H47"/>
      <use id="double-example" class="door" x="-18" y="0" xlink:href="#double-door"/>
    </g>
  </g>
  <g id="sample-original-leaf" class="catalog-cell" transform="translate(1100 169)">
    <text id="caption-original-leaf" class="sample-caption" x="0" y="64">Diagonal leaf · arc-free</text>
    <g id="art-original-leaf" class="specimen">
      <path id="arc-free-jambs" class="wall" d="M-44 0H-12M12 0H44"/>
      <path id="arc-free-leaf" class="door-leaf" d="M-12 0L5 -17"/>
    </g>
  </g>
  <g id="sample-original-pair" class="catalog-cell" transform="translate(1300 169)">
    <text id="caption-original-pair" class="sample-caption" x="0" y="64">Paired leaves · arc-free</text>
    <g id="art-original-pair" class="specimen">
      <path id="arc-free-pair-jambs" class="wall" d="M-44 0H-18M18 0H44"/>
      <path id="arc-free-leaves" class="door-leaf" d="M-18 0L-5 -13M18 0L5 -13"/>
    </g>
  </g>
  <g id="sample-bathroom-skirt" class="catalog-cell" transform="translate(100 291)">
    <text id="caption-bathroom-skirt" class="sample-caption" x="0" y="64">Restroom · skirted figure</text>
    <g id="art-bathroom-skirt" class="specimen">
      <use id="example-bathroom-skirt" class="icon icon-bathroom-skirt" x="0" y="0" xlink:href="#symbol-bathroom-skirt"/>
    </g>
  </g>
  <g id="sample-bathroom-straight" class="catalog-cell" transform="translate(300 291)">
    <text id="caption-bathroom-straight" class="sample-caption" x="0" y="64">Restroom · straight figure</text>
    <g id="art-bathroom-straight" class="specimen">
      <use id="example-bathroom-straight" class="icon icon-bathroom-straight" x="0" y="0" xlink:href="#symbol-bathroom-straight"/>
    </g>
  </g>
  <g id="sample-elevator" class="catalog-cell" transform="translate(500 291)">
    <text id="caption-elevator" class="sample-caption" x="0" y="64">Elevator</text>
    <g id="art-elevator" class="specimen">
      <use id="example-elevator" class="icon icon-elevator" x="0" y="0" xlink:href="#symbol-elevator"/>
    </g>
  </g>
  <g id="sample-exit" class="catalog-cell" transform="translate(700 291)">
    <text id="caption-exit" class="sample-caption" x="0" y="64">Exit arrow</text>
    <g id="art-exit" class="specimen">
      <use id="example-exit" class="icon icon-exit" x="0" y="0" xlink:href="#symbol-exit"/>
    </g>
  </g>
  <g id="sample-stairs-up" class="catalog-cell" transform="translate(900 291)">
    <text id="caption-stairs-up" class="sample-caption" x="0" y="64">Level change · up</text>
    <g id="art-stairs-up" class="specimen">
      <use id="example-stairs-up" class="icon icon-stairs-up" x="0" y="0" xlink:href="#symbol-stairs-up"/>
    </g>
  </g>
  <g id="sample-stairs-down" class="catalog-cell" transform="translate(1100 291)">
    <text id="caption-stairs-down" class="sample-caption" x="0" y="64">Level change · down</text>
    <g id="art-stairs-down" class="specimen">
      <use id="example-stairs-down" class="icon icon-stairs-down" x="0" y="0" xlink:href="#symbol-stairs-down"/>
    </g>
  </g>
  <g id="sample-printer" class="catalog-cell" transform="translate(1300 291)">
    <text id="caption-printer" class="sample-caption" x="0" y="64">Printer / copier</text>
    <g id="art-printer" class="specimen">
      <use id="example-printer" class="icon icon-printer" x="0" y="0" xlink:href="#symbol-printer"/>
    </g>
  </g>
  <g id="sample-recycling" class="catalog-cell" transform="translate(100 413)">
    <text id="caption-recycling" class="sample-caption" x="0" y="64">Recycling</text>
    <g id="art-recycling" class="specimen">
      <use id="example-recycling" class="icon icon-recycling" x="0" y="0" xlink:href="#symbol-recycling"/>
    </g>
  </g>
  <g id="sample-mail" class="catalog-cell" transform="translate(300 413)">
    <text id="caption-mail" class="sample-caption" x="0" y="64">Mail</text>
    <g id="art-mail" class="specimen">
      <use id="example-mail" class="icon icon-mail" x="0" y="0" xlink:href="#symbol-mail"/>
    </g>
  </g>
  <g id="sample-water" class="catalog-cell" transform="translate(500 413)">
    <text id="caption-water" class="sample-caption" x="0" y="64">Drinking water</text>
    <g id="art-water" class="specimen">
      <use id="example-water" class="icon icon-water" x="0" y="0" xlink:href="#symbol-water"/>
    </g>
  </g>
  <g id="sample-appliance" class="catalog-cell" transform="translate(700 413)">
    <text id="caption-appliance" class="sample-caption" x="0" y="64">Two-compartment appliance</text>
    <g id="art-appliance" class="specimen">
      <use id="example-appliance" class="icon icon-appliance" x="0" y="0" xlink:href="#symbol-appliance"/>
    </g>
  </g>
  <g id="sample-seating" class="catalog-cell" transform="translate(900 413)">
    <text id="caption-seating" class="sample-caption" x="0" y="64">Seating</text>
    <g id="art-seating" class="specimen">
      <use id="example-seating" class="icon icon-seating" x="0" y="0" xlink:href="#symbol-seating"/>
    </g>
  </g>
  <g id="sample-food" class="catalog-cell" transform="translate(1100 413)">
    <text id="caption-food" class="sample-caption" x="0" y="64">Food service</text>
    <g id="art-food" class="specimen">
      <use id="example-food" class="icon icon-food" x="0" y="0" xlink:href="#symbol-food"/>
    </g>
  </g>
  <g id="sample-security" class="catalog-cell" transform="translate(1300 413)">
    <text id="caption-security" class="sample-caption" x="0" y="64">Shield and star</text>
    <g id="art-security" class="specimen">
      <use id="example-security" class="icon icon-security" x="0" y="0" xlink:href="#symbol-security"/>
    </g>
  </g>
  <g id="sample-information" class="catalog-cell" transform="translate(100 535)">
    <text id="caption-information" class="sample-caption" x="0" y="64">Information</text>
    <g id="art-information" class="specimen">
      <use id="example-information" class="icon icon-information" x="0" y="0" xlink:href="#symbol-information"/>
    </g>
  </g>
  <g id="sample-credential" class="catalog-cell" transform="translate(300 535)">
    <text id="caption-credential" class="sample-caption" x="0" y="64">Identification card</text>
    <g id="art-credential" class="specimen">
      <use id="example-credential" class="icon icon-credential" x="0" y="0" xlink:href="#symbol-credential"/>
    </g>
  </g>
  <g id="sample-service" class="catalog-cell" transform="translate(500 535)">
    <text id="caption-service" class="sample-caption" x="0" y="64">Service marker · tentative</text>
    <g id="art-service" class="specimen">
      <use id="example-service" class="icon icon-service" x="0" y="0" xlink:href="#symbol-service"/>
    </g>
  </g>
  <g id="sample-road" class="catalog-cell" transform="translate(700 535)">
    <text id="caption-road" class="sample-caption" x="0" y="64">Path marker · tentative</text>
    <g id="art-road" class="specimen">
      <use id="example-road" class="icon icon-road" x="0" y="0" xlink:href="#symbol-road"/>
    </g>
  </g>
  <g id="sample-warning" class="catalog-cell" transform="translate(900 535)">
    <text id="caption-warning" class="sample-caption" x="0" y="64">Warning</text>
    <g id="art-warning" class="specimen">
      <use id="example-warning" class="icon icon-warning" x="0" y="0" xlink:href="#symbol-warning"/>
    </g>
  </g>
  <g id="sample-bicycle" class="catalog-cell" transform="translate(1100 535)">
    <text id="caption-bicycle" class="sample-caption" x="0" y="64">Cycling</text>
    <g id="art-bicycle" class="specimen">
      <use id="example-bicycle" class="icon icon-bicycle" x="0" y="0" xlink:href="#symbol-bicycle"/>
    </g>
  </g>
  <g id="sample-workstation" class="catalog-cell" transform="translate(1300 535)">
    <text id="caption-workstation" class="sample-caption" x="0" y="64">Workstation · green badge</text>
    <g id="art-workstation" class="specimen">
      <use id="example-workstation" class="icon icon-workstation" x="0" y="0" xlink:href="#symbol-workstation"/>
    </g>
  </g>
  <g id="sample-resource" class="catalog-cell" transform="translate(100 657)">
    <text id="caption-resource" class="sample-caption" x="0" y="64">Resource glyph · no badge</text>
    <g id="art-resource" class="specimen">
      <rect id="resource-ground" class="fill-meeting" x="-31" y="-20" width="62" height="40"/>
      <use id="example-resource" class="icon icon-resource" x="0" y="0" xlink:href="#symbol-resource"/>
    </g>
  </g>
  <g id="sample-white" class="catalog-cell" transform="translate(300 657)">
    <text id="caption-white" class="sample-caption" x="0" y="64">Unshaded white</text>
    <g id="art-white" class="specimen">
      <rect id="white-backing" class="base-gray" x="-43" y="-24" width="86" height="48"/>
      <rect id="white-sample" class="base-white" x="-40" y="-21" width="80" height="42"/>
    </g>
  </g>
  <g id="sample-gray" class="catalog-cell" transform="translate(500 657)">
    <text id="caption-gray" class="sample-caption" x="0" y="64">Base gray</text>
    <g id="art-gray" class="specimen">
      <rect id="gray-sample" class="base-gray" x="-40" y="-21" width="80" height="42"/>
    </g>
  </g>
  <g id="sample-green" class="catalog-cell" transform="translate(700 657)">
    <text id="caption-green" class="sample-caption" x="0" y="64">Green overlay</text>
    <g id="art-green" class="specimen">
      <path id="green-underprint" class="wall" d="M-40 -21H-28V-11"/>
      <rect id="green-sample" class="fill-meeting" x="-40" y="-21" width="80" height="42"/>
    </g>
  </g>
  <g id="sample-pink" class="catalog-cell" transform="translate(900 657)">
    <text id="caption-pink" class="sample-caption" x="0" y="64">Raspberry overlay</text>
    <g id="art-pink" class="specimen">
      <path id="pink-underprint" class="wall" d="M-40 -21H-28V-11"/>
      <rect id="pink-sample" class="fill-resource-pink" x="-40" y="-21" width="80" height="42"/>
    </g>
  </g>
  <g id="sample-restricted" class="catalog-cell" transform="translate(1100 657)">
    <text id="caption-restricted" class="sample-caption" x="0" y="64">Restricted outline</text>
    <g id="art-restricted" class="specimen">
      <rect id="restricted-sample" class="border-restricted" x="-40" y="-21" width="80" height="42"/>
    </g>
  </g>
  <g id="sample-number" class="catalog-cell" transform="translate(1300 657)">
    <text id="caption-number" class="sample-caption" x="0" y="64">Identifier</text>
    <g id="art-number" class="specimen">
      <text id="number-type" class="label-room" x="0" y="5">101</text>
    </g>
  </g>
  <g id="sample-descriptive" class="catalog-cell" transform="translate(100 779)">
    <text id="caption-descriptive" class="sample-caption" x="0" y="64">Descriptive name</text>
    <g id="art-descriptive" class="specimen">
      <text id="descriptive-type" class="label-description" x="0" y="5">CONF</text>
    </g>
  </g>
  <g id="sample-fine" class="catalog-cell" transform="translate(300 779)">
    <text id="caption-fine" class="sample-caption" x="0" y="64">Secondary text</text>
    <g id="art-fine" class="specimen">
      <text id="fine-type" class="label-fine" x="0" y="5">12 sf</text>
    </g>
  </g>
  <g id="sample-overlay" class="catalog-cell" transform="translate(500 779)">
    <text id="caption-overlay" class="sample-caption" x="0" y="64">Overlay caption</text>
    <g id="art-overlay" class="specimen">
      <rect id="overlay-background" class="fill-meeting" x="-40" y="-20" width="80" height="40"/>
      <text id="overlay-type" class="label-overlay" x="0" y="5">CONF</text>
    </g>
  </g>
  <g id="sample-wrapped" class="catalog-cell" transform="translate(700 779)">
    <text id="caption-wrapped" class="sample-caption" x="0" y="64">Wrapped / truncated caption</text>
    <g id="art-wrapped" class="specimen">
      <rect id="wrapped-background" class="fill-meeting" x="-40" y="-20" width="80" height="40"/>
      <text id="wrapped-type" class="label-overlay" x="0" y="-1">CONF</text>
      <text id="truncated-type" class="label-overlay" x="0" y="13">SP…</text>
    </g>
  </g>
  <g id="sample-suffix" class="catalog-cell" transform="translate(900 779)">
    <text id="caption-suffix" class="sample-caption" x="0" y="64">Alphanumeric identifier</text>
    <g id="art-suffix" class="specimen">
      <text id="suffix-type" class="label-room" x="0" y="5">1A</text>
    </g>
  </g>
  <g id="sample-legend" class="catalog-cell" transform="translate(1100 779)">
    <text id="caption-legend" class="sample-caption" x="0" y="64">Restriction legend</text>
    <g id="art-legend" class="specimen">
      <rect id="legend-key" class="border-restricted" x="-55" y="-9" width="18" height="18"/>
      <text id="legend-type" class="label-room" x="9" y="5">Restricted</text>
    </g>
  </g>
  <g id="sample-stairs" class="catalog-cell" transform="translate(1300 779)">
    <text id="caption-stairs" class="sample-caption" x="0" y="64">Stair treads and travel mark</text>
    <g id="art-stairs" class="specimen">
      <use id="stairs-sample" class="stairs" x="0" y="0" xlink:href="#tread-set"/>
    </g>
  </g>
  <g id="sample-fan" class="catalog-cell" transform="translate(100 901)">
    <text id="caption-fan" class="sample-caption" x="0" y="64">Fan of treads</text>
    <g id="art-fan" class="specimen">
      <path id="fan-edges" class="wall" d="M-41 15Q-9 11 28 -19M-37 26Q-3 22 37 -10"/>
      <path id="fan-treads" class="tread" d="M-36 14L-32 25M-30 13L-25 24M-23 11L-18 22M-16 8L-11 20M-9 5L-3 16M-2 1L5 12M5 -3L12 8M12 -8L19 3M19 -13L26 -3M26 -18L33 -8"/>
    </g>
  </g>
  <g id="sample-column" class="catalog-cell" transform="translate(300 901)">
    <text id="caption-column" class="sample-caption" x="0" y="64">Hollow structural mark</text>
    <g id="art-column" class="specimen">
      <path id="column-wall" class="wall" d="M-40 0H40"/>
      <rect id="column-box" class="wall" x="-5" y="0" width="10" height="10" fill="white" style="fill:#FFFFFF"/>
    </g>
  </g>
  <g id="sample-shaft" class="catalog-cell" transform="translate(500 901)">
    <text id="caption-shaft" class="sample-caption" x="0" y="64">Framed shaft</text>
    <g id="art-shaft" class="specimen">
      <rect id="shaft-frame" class="wall" x="-24" y="-16" width="48" height="32"/>
      <path id="shaft-cross" class="wall" d="M-20 -12H20V12H-20ZM-20 -12L20 12M20 -12L-20 12"/>
    </g>
  </g>
  <g id="sample-dash" class="catalog-cell" transform="translate(700 901)">
    <text id="caption-dash" class="sample-caption" x="0" y="64">Dashed divider</text>
    <g id="art-dash" class="specimen">
      <path id="dashed-rule" class="partition-dashed" d="M-42 0H42"/>
    </g>
  </g>
  <g id="sample-fixture" class="catalog-cell" transform="translate(900 901)">
    <text id="caption-fixture" class="sample-caption" x="0" y="64">Fixture outline</text>
    <g id="art-fixture" class="specimen">
      <path id="fixture-frame" class="wall" d="M-33 -8H21V-2H33V9H-33Z"/>
    </g>
  </g>
  <g id="sample-dot" class="catalog-cell" transform="translate(1100 901)">
    <text id="caption-dot" class="sample-caption" x="0" y="64">Isolated dot</text>
    <g id="art-dot" class="specimen">
      <circle id="dot-mark" class="point-mark" cx="0" cy="0" r="1.6"/>
    </g>
  </g>
  <g id="sample-overlap" class="catalog-cell" transform="translate(1300 901)">
    <text id="caption-overlap" class="sample-caption" x="0" y="64">Badge rim masking linework</text>
    <g id="art-overlap" class="specimen">
      <rect id="overlap-gray" class="base-gray" x="-45" y="-24" width="90" height="48"/>
      <path id="overlap-wall" class="wall" d="M-44 0H44"/>
      <use id="overlap-badge" class="icon icon-mail" x="0" y="0" xlink:href="#symbol-mail"/>
    </g>
  </g>
</svg>
```

## mini_floor.svg

```svg
<?xml version='1.0' encoding='UTF-8'?>
<!-- Scale: 1 SVG unit = 1 native raster pixel at declared size. Pixels per foot unknown. Synthetic single-door radius = 24 px, implying a 24 px opening; paired leaves use 18 px each. Arcs span 45 degrees to preserve the diagonal leaf. -->
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" id="mini-floor" class="notation-fixture" version="1.1" width="720" height="510" viewBox="0 0 720 510">
  <defs id="notation-definitions" class="definitions">
    <style id="notation-styles" class="styles" type="text/css">
  .wall,.door-leaf,.door-arc,.detail,.tread,.wall-exterior,.partition-dashed,.border-restricted {fill:none;stroke:#000000;stroke-linejoin:miter;stroke-linecap:butt}
  .wall,.door-leaf {stroke-width:2.4}
  .wall-exterior {stroke-width:6}
  .door-arc {stroke-width:1;stroke:#666666}
  .tread,.detail {stroke-width:1.2}
  .partition-dashed {stroke-width:2;stroke-dasharray:6 5}
  .border-restricted {stroke:#DF0029;stroke-width:6.5}
  .base-gray {fill:#C4C6C8}
  .base-white,.badge-rim {fill:#FFFFFF}
  .fill-meeting {fill:#308241;fill-opacity:.8;stroke:#3D864E;stroke-width:2.5}
  .fill-resource-pink {fill:#D3003C;fill-opacity:.8;stroke:#AF0336;stroke-width:2.5}
  .badge-purple {fill:#8C52BE;fill-opacity:.8}
  .badge-green {fill:#599A69}
  .glyph-line {fill:none;stroke:#FFFFFF;stroke-width:1.9;stroke-linejoin:round;stroke-linecap:round}
  .glyph-solid {fill:#FFFFFF;stroke:none}
  text {font-family:sans-serif;font-weight:normal;text-anchor:middle;fill:#000000}
  .label-room {font-size:14px}
  .label-description {font-size:18px}
  .label-fine {font-size:10px}
  .label-overlay {fill:#FFFFFF;font-size:12px}
  .sample-caption {fill:#686868;font-size:11px}
</style>
    <g id="symbol-bathroom-skirt" class="icon icon-bathroom-skirt">
      <g id="bathroom-skirt-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="bathroom-skirt-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="bathroom-skirt-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="bathroom-skirt-silhouette" class="glyph-solid" d="M-2 -4L2 -4 6 3H2V9H-2V3H-6Z"/>
        <circle id="bathroom-skirt-dot-1" class="glyph-solid" cx="0" cy="-8" r="2.3"/>
      </g>
    </g>
    <g id="symbol-water" class="icon icon-water">
      <g id="water-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="water-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="water-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="water-outline" class="glyph-line" d="M0 -10C-2 -7-8 -2-8 3A8 8 0 0 0 8 3C8 -2 3 -7 0 -10ZM-4 3Q-4 7 0 7"/>
      </g>
    </g>
    <g id="symbol-stairs-up" class="icon icon-stairs-up">
      <g id="stairs-up-drawing" class="icon-drawing" transform="scale(1.02778)">
        <circle id="stairs-up-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="stairs-up-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="stairs-up-outline" class="glyph-line" d="M-6 1L0 -5 6 1M-6 7L0 1 6 7"/>
      </g>
    </g>
    <g id="symbol-elevator" class="icon icon-elevator">
      <g id="elevator-drawing" class="icon-drawing" transform="scale(1.00000)">
        <circle id="elevator-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="elevator-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="elevator-outline" class="glyph-line" d="M-9 -9H9V9H-9Z"/>
        <path id="elevator-silhouette" class="glyph-solid" d="M-6 -2H-2L-2.6 5H-5.4ZM1 -2L4 -6 7 -2ZM1 1H7L4 5Z"/>
        <circle id="elevator-dot-1" class="glyph-solid" cx="-4" cy="-5" r="1.6"/>
      </g>
    </g>
    <g id="symbol-resource" class="icon icon-resource">
      <g id="resource-drawing" class="icon-drawing" transform="scale(0.61111)">
        <path id="resource-outline" class="glyph-line" d="M-8 1V-7Q-8 -9-6 -9H6Q8 -9 8 -7V1ZM-9 3H9M-11 -1L-9 4-11 8M11 -1L9 4 11 8M-5 3V8M5 3V8M-3 -1Q0 -5 3 -1"/>
        <circle id="resource-dot-1" class="glyph-solid" cx="0" cy="-5" r="1.3"/>
      </g>
    </g>
    <g id="symbol-warning" class="icon icon-warning">
      <g id="warning-drawing" class="icon-drawing" transform="scale(0.69444)">
        <circle id="warning-rim" class="badge-rim" cx="0" cy="0" r="20" fill="none" style="fill:none;stroke:#FFFFFF;stroke-width:4"/>
        <circle id="warning-disk" class="badge-purple" cx="0" cy="0" r="18"/>
        <path id="warning-outline" class="glyph-line" d="M0 -12L12 10H-12ZM0 -4V2"/>
        <circle id="warning-dot-1" class="glyph-solid" cx="0" cy="6" r="1.1"/>
      </g>
    </g>
    <g id="swing" class="door">
      <path id="swing-arc" class="door-arc" d="M24 0A24 24 0 0 0 16.971 -16.971"/>
      <path id="swing-leaf" class="door-leaf" d="M0 0L16.971 -16.971"/>
    </g>
    <g id="tread-set" class="stairs">
      <rect id="tread-frame" class="wall" x="-30" y="-15" width="60" height="30"/>
      <path id="parallel-treads" class="tread" d="M-25 -15V15 M-20 -15V15 M-15 -15V15 M-10 -15V15 M-5 -15V15 M0 -15V15 M5 -15V15 M10 -15V15 M15 -15V15 M20 -15V15 M25 -15V15"/>
      <path id="stair-midline" class="detail" d="M-30 0H23M16 -4L23 0 16 4"/>
    </g>
  </defs>
  <rect id="canvas" class="base-white" x="0" y="0" width="720" height="510"/>
  <g id="floor-shading" class="floor-areas">
    <rect id="upper-middle-gray" class="base-gray" x="336" y="32" width="162" height="186"/>
    <rect id="upper-east-gray" class="base-gray" x="498" y="94" width="174" height="124"/>
    <path id="partial-lower-west-gray" class="base-gray" d="M36 280H232V436H36V360L58 338H36Z"/>
    <rect id="lower-east-gray" class="base-gray" x="512" y="280" width="160" height="124"/>
  </g>
  <g id="architectural-walls" class="walls">
    <path id="stepped-exterior" class="wall-exterior" d="M280 32H264V70H36V436H232V474H512V404H672V94H498V32H304"/>
    <path id="secondary-exterior-contour" class="detail" d="M42 212V76H258"/>
    <path id="west-spur" class="wall" d="M264 70V136M264 160V218H36"/>
    <path id="east-spur" class="wall" d="M336 32V110M336 134V218H568M592 218H672"/>
    <path id="upper-divider" class="wall" d="M498 94V218"/>
    <path id="lower-corridor" class="wall" d="M36 280H156M180 280H306M330 280H576M600 280H672"/>
    <path id="lower-west-divider" class="wall" d="M232 280V436"/>
    <path id="lower-east-divider" class="wall" d="M512 280V404"/>
  </g>
  <g id="hinged-openings" class="doors">
    <g id="door-meeting" class="door" transform="translate(264 160) rotate(-90)">
      <use id="swing-meeting" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
    <g id="door-washroom" class="door" transform="translate(336 110) rotate(90)">
      <use id="swing-washroom" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
    <g id="door-upper-east" class="door" transform="translate(568 218) rotate(0)">
      <use id="swing-upper-east" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
    <g id="door-lower-west" class="door" transform="translate(180 280) rotate(180)">
      <use id="swing-lower-west" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
    <g id="door-lower-middle" class="door" transform="translate(330 280) rotate(180)">
      <use id="swing-lower-middle" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
    <g id="door-lower-east" class="door" transform="translate(600 280) rotate(180)">
      <use id="swing-lower-east" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
    <g id="door-entry" class="door" transform="translate(280 32) rotate(0)">
      <use id="swing-entry" class="door-swing" x="0" y="0" xlink:href="#swing"/>
    </g>
  </g>
  <g id="plan-detail" class="markings">
    <use id="stair-drawing" class="stairs" x="280" y="245" xlink:href="#tread-set"/>
    <path id="dashed-divider" class="partition-dashed" d="M395 245H472"/>
    <rect id="touching-column" class="wall" x="498" y="153" width="9" height="9"/>
    <path id="lift-shaft" class="wall" d="M78 316H111V341H78ZM81 319L108 338M108 319L81 338"/>
  </g>
  <g id="base-labels" class="labels">
    <text id="room-101" class="label-room" x="155" y="120">101</text>
    <text id="room-102" class="label-room" x="418" y="149">102</text>
    <text id="room-103" class="label-room" x="579" y="161">103</text>
    <text id="room-104" class="label-room" x="158" y="360">104</text>
    <text id="room-105" class="label-room" x="375" y="390">105</text>
    <text id="room-106" class="label-room" x="607" y="357">106</text>
    <text id="meeting-base-name" class="label-room" x="158" y="161">CONF</text>
    <text id="resource-base-type" class="label-room" x="472" y="327">1A</text>
    <text id="utility-type" class="label-fine" x="609" y="372">IT</text>
  </g>
  <g id="resource-highlights" class="highlights">
    <rect id="meeting-highlight" class="fill-meeting" x="38" y="72" width="224" height="144"/>
    <rect id="resource-highlight" class="fill-resource-pink" x="441" y="282" width="69" height="83"/>
    <use id="meeting-resource-symbol" class="icon icon-resource" x="155" y="134" xlink:href="#symbol-resource"/>
    <use id="compact-resource-symbol" class="icon icon-resource" x="474" y="311" xlink:href="#symbol-resource"/>
    <text id="meeting-caption" class="label-overlay" x="161" y="161">CONF</text>
    <text id="compact-caption-line" class="label-overlay" x="474" y="331">TEST</text>
    <text id="compact-caption-truncated" class="label-overlay" x="474" y="345">SP…</text>
  </g>
  <g id="special-borders" class="boundaries">
    <rect id="restricted-outline" class="border-restricted" x="512" y="280" width="160" height="124"/>
  </g>
  <g id="amenities" class="map-badges">
    <use id="map-stairs-up" class="icon icon-stairs-up" x="253" y="245" xlink:href="#symbol-stairs-up"/>
    <use id="map-elevator" class="icon icon-elevator" x="87" y="317" xlink:href="#symbol-elevator"/>
    <use id="map-bathroom-skirt" class="icon icon-bathroom-skirt" x="409" y="102" xlink:href="#symbol-bathroom-skirt"/>
    <use id="map-water" class="icon icon-water" x="441" y="113" xlink:href="#symbol-water"/>
    <use id="map-warning" class="icon icon-warning" x="592" y="280" xlink:href="#symbol-warning"/>
  </g>
  <rect id="restricted-key" class="border-restricted" x="566" y="446" width="19" height="19"/>
  <text id="restricted-key-caption" class="label-room" x="625" y="461">Restricted</text>
</svg>
```

## Rendering assumptions

The symbol catalog includes both optional 45-degree swing arcs and arc-free diagonal leaves. Use arc-free leaves for the larger floor fixtures. Color values may vary with rasterization. Physical height, riser dimensions and real-world scale require separate calibration. Glyph shape alone does not establish occupancy status.

## Floor-level acceptance criteria

| Object | Expected extraction and 3D behavior |
|---|---|
| Office or conference room | One selectable room per enclosure. Multiple doors may serve one conference room. Tables and chairs remain furniture. |
| Bathroom | The entire enclosing floor area has type `bathroom`. This applies to the far side of a large room and to each arm of an L-shaped room. Preserve each visible badge with the same owner ID when appropriate. |
| Corridor section | One circulation space may bend or span several rectangular drawing primitives. Connect sections with a door wherever a cross-wall has a marked opening. Check alternate routes when more than one such door exists. |
| Column or wall-attached pier | Represent the full footprint as solid material with collision. Preserve the room and usable circulation around it. |
| Stairs, voids and lift shafts | Group repeated tread marks into the authored stair assembly. Retain an open landing between adjoining flights. Leave voids without a slab. Keep lift shafts distinct from occupiable rooms. |
| Floor shading | Occupants can cross a change of shading inside an open floor area. Wall strokes and marked openings determine where traversal changes. |

### Extended fixture inventory

Fixtures 01–06 cover angled and curved walls, fan-shaped stairs, offset flights, open halls, pillars, lift shafts and paired doors. Fixtures 07–10 exercise complete floors. Room counts include offices, conference rooms and bathrooms. Circulation is counted separately. The final column is a subset of the door total.

| Fixture | Rooms | Conference rooms | Bathrooms | Circulation sections | All doors | Corridor doors |
|---|---:|---:|---:|---:|---:|---:|
| 07 Long office hall | 18 | 2 | 2 | 2 | 19 | 1 |
| 08 Conference crossroads | 6 | 3 | 2 | 3 | 9 | 2 |
| 09 Dogleg learning wing | 10 | 1 | 2 | 3 | 12 | 2 |
| 10 Ring around a conference suite | 12 | 2 | 2 | 2 | 15 | 2 |

In the companion package, import a PNG from `inputs/`. Its matching `expected/*.json` defines the scoring data in image pixels from the upper left. Open the matching SVG in `source/` to inspect geometry. On the complex floors, check each listed door at its jamb pair, verify both endpoint spaces, and test traversal. In fixtures 08 and 10, room and corridor doors can provide alternate routes; an open alternate route does not prove the selected opening works.

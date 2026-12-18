# 12 — Real-Plan Validation and Data Handling

> **Current Work Week scope:** Use structured floorplan JSON and invented fixtures for Claude, the repository, and shared tests. Keep actual plans and their derived JSON in the private authoring and local 9to5 workflow. The screenshot validation loop below documents the original importer.

## 1. Data-handling rules (MUST)

1. Real floor plan screenshots are processed **only** on the user's work laptop, inside 9to5 (browser storage and user-exported files).
2. Real plans, diagnostic overlays of real plans, real room names and real layouts MUST NOT be:
   - committed to the repository, added to fixtures, or attached to issues or merge requests;
   - given to any AI service that is not approved for that data;
   - shown in the demo presentation.
3. Only **text descriptions of failures** (no coordinates, room names or layout details) may cross from the approved environment to the development environment.
4. Every real-plan failure is reproduced as a new **invented** synthetic fixture (see `fixtures/README.md`).
5. Exported `.9to5.json` files exclude images by default (NFR-PRIV-01). Treat building files of real buildings with the same care as the screenshots.

## 2. Validation loop

```mermaid
flowchart LR
  A[Real screenshot<br/>work laptop] --> B[9to5 import]
  B --> C[Diagnostic overlay + report]
  C --> D[Approved internal AI<br/>compares screenshot and overlay]
  D --> E[Text-only failure description]
  E --> F[Development: new synthetic fixture<br/>reproducing the failure]
  F --> G[Fix pipeline + golden test]
  G --> B
```

1. Import the real floor in 9to5. Export the diagnostic overlay PNG and report JSON (Step 4 of the wizard).
2. In the approved AI environment, provide the original screenshot and the overlay, using the prompt in §3.
3. Review the AI's answer: remove anything that reveals the layout or names. Keep only the failure patterns.
4. Bring the sanitized text to the development environment. Create a minimal invented SVG fixture that shows the same pattern, add truth annotations, and regenerate truth (`node tools/make-fixture-truth.mjs`).
5. Fix the pipeline until the new golden test passes and no existing golden test regresses.
6. Re-import the real floor to confirm.

The report JSON contains counts, confidences, warning codes and timings, but no coordinates or text. It may be shared directly if your data rules allow; check first.

## 3. Prompt for the approved AI (failure description)

```
I'm testing software that converts floor plan screenshots into game levels. Image 1 is the original floor plan.
Image 2 is the software's detection overlay drawn on top of a faded copy:
red = walls, green line + orange stroke = door (gap + leaf), dashed green = opening, blue circles = recognized icons
(magenta "?" = unrecognized), cyan boxes = text found, colored fills = rooms, crimson hatch = restricted area,
green/raspberry outlines = bookable areas, gray hatch = obstacles (stairs, columns, shafts), yellow triangles = warnings.

List every detection error as a GENERAL PATTERN, grouped by type:
- missed walls, extra walls (non-walls detected as walls), missed doors, false doors, wrong door swing,
  merged or split rooms, missed or wrong icons, missed or misread text, restricted/bookable errors, obstacles.
For each pattern: describe the visual situation that causes it (e.g., "door leaf partly hidden under an icon",
"thin double exterior wall detected as two walls"), how often it occurs (rough count), and what the correct
interpretation would be.

STRICT RULES: Do not mention room numbers, names, text content, the building's shape, dimensions, positions,
or anything that would allow reconstructing the layout. Describe patterns only.
```

## 4. Notation drift

If the AI or the user notices notation not covered by doc 04 (new icon glyphs, new colors, new line styles):
1. Ask the approved AI for a notation-only description using the original notation prompt (style, colors, sizes; no layout).
2. Update doc 04 and the default `ImportProfile`. Add the new elements to `fixtures/source/notation_sheet.svg` and to a fixture floor.

## 5. Acceptance on real data (AC-3)

Track for each real floor: time to a usable floor, number of manual edits by type, warnings, and the final golden-equivalent quality judged by the user (walkable, rooms correct, connectors correct). Record only aggregated numbers in the repo (e.g., in `docs/validation-log.md`), never layout details.

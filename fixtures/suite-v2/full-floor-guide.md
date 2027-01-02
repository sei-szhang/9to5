# Full-floor scale and density tests

Import the PNG files under `inputs/`. The full-floor extension adds eleven raster inputs made from three invented layouts. Case 11 uses parallel office banks and cross-halls, case 12 uses straight galleries with corner returns around a rectangular courtyard, and case 13 uses five long galleries, short cross-halls and stepped office wings.

**Contents:** [Run order](#run-order) · [Expected results](#expected-results) ·
[What to compare](#what-to-compare) · [Reference-image validation](#reference-image-validation)

## Run order

1. Run the native case 13 first and match rooms, bathroom owners, door endpoints, columns and stair assemblies against its JSON. Match individual objects before comparing totals.
2. Run the clean 0.80× and 1.25× vector renders of that layout. Normalize detected coordinates by the stated scale before comparing the same object across runs. Small rounding differences at an image edge are expected. Check whether the importer resizes the input internally; if available, record the actual extraction dimensions as well.
3. Compare case 13 at native resolution with the 1.50× enlargement made from the native PNG using nearest-neighbor sampling. Compare the native PNG separately with the same-size codec case, produced by a WebP quality-76 round trip and saved as PNG. These are separate tests of pixel sampling and compression. For these two scenarios the SVG represents the intended geometry and the PNG is the authoritative test input.
4. Repeat the three-scale comparison on cases 11 and 12. Run the existing small fixtures when a failure needs isolation.

## Expected results

Circulation sections are listed separately from rooms. Paired leaves in one opening count as one door. Corridor doors are included in the door total. Expected counts are identical at all scales of the same layout.

| Layout | Native dimensions | Rooms | Bathrooms | Conferences | Circulation sections | Doors | Corridor doors | Badges | Stairs | Columns |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 11_parallel_wings | 1400 × 1060 | 55 | 7 | 8 | 13 | 77 | 14 | 16 | 6 | 18 |
| 12_courtyard_wing | 1512 × 1024 | 72 | 7 | 6 | 8 | 88 | 10 | 13 | 4 | 12 |
| 13_terraced_exchange | 1592 × 1020 | 81 | 11 | 11 | 23 | 118 | 26 | 26 | 10 | 30 |

## What to compare

The JSON uses native output pixels with the origin at the upper left. Every scenario has its own scaled room seeds, space polygons, jamb pairs, badge centers, and bounding boxes. Use the interior seed to associate a detected region with its expected owner. The space polygons describe gross footprints, before subtracting structural solids. A bathroom pictogram belongs to its entire containing bathroom. Each bathroom has independent interior probe points. A corridor-to-corridor door connects two circulation sections. Keep each marked opening, including parallel routes that connect the same endpoints. Stairs are single flights without a specified inter-floor destination. The center of case 12 is exterior.

Report missed and extra rooms and doors separately. For each detected door, check both adjacent spaces and whether the opening is traversable. Track badge recognition, whole-room bathroom assignment, and false rooms inside columns or tread marks. Score a missing object once per scenario and report the first scale at which it disappears. The suite specifies footprint and connectivity; world-unit scale and floor height remain application inputs.

## Reference-image validation

Temporarily sealing annotated openings separated every named room and circulation region in all eleven PNGs. With the openings restored, all named regions were connected. Each doorway neighborhood was checked for a passage between its two expected sides, and each bathroom probe resolved to its owner with doors sealed. These checks concern the test inputs. Run the building editor to assess its extraction and collision behavior.

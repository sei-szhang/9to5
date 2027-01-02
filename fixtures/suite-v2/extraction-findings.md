# Building editor extraction findings

**Contents:** [Decision](#decision) ·
[Findings from an independent export review](#findings-from-an-independent-export-review) ·
[Recommended engineering sequence](#recommended-engineering-sequence) ·
[Run the supplied tools](#run-the-supplied-tools) · [Verification scope](#verification-scope)

## Decision

Investigate how detected wall segments become separate room polygons first. A parser run found a divider between neighboring offices, yet interior points on opposite sides of that divider belong to the same exported restroom. Fixing the badge classifier alone cannot restore that boundary.

## Findings from an independent export review

| Evidence | Interpretation |
|---|---|
| The largest room polygon covers 432,680.5 px², or 29.66% of the image. The median room polygon is 5,197 px². Both restroom badges explicitly reference the largest polygon; it also contains the centers of 31 OCR boxes classified as room numbers. | The export merges distinct spaces into one restroom. The two badge assignments agree with the erroneous geometry. Multiple bathroom symbols in one real bathroom are valid, so badge count alone should never trigger a split. |
| An interior divider exists in the wall export, and the same restroom polygon contains points on both sides within neighboring offices. | The wall detector found this particular divider. An open boundary elsewhere, a segmentation-stage failure, or polygon construction/export could still merge those spaces. The exports do not identify the first failing stage. |
| The export contains 101 door records comprising 71 singles, five doubles, and 25 plain openings. Of these, 95 reference two distinct walls, five reference one, and one references none. Every listed reference resolves. The UI reported 15 attachment errors. | Counting absent host references cannot reproduce the 15 errors. Inspect the validator's rule, the evaluated geometry and the actual door IDs before tuning snap distance. |
| Seventeen badges were localized. Eleven received a known class and six were marked unknown. A visually identifiable elevator icon was localized and exported as unknown. The sanitized export lists zero stairs or elevators. | Add separate scores for icon localization, icon class, and vertical-connector creation. The example establishes a classification miss, while the downstream connector logic is unverified. |
| The reported 83.4% confidence belongs to a door-leaf scale estimate using 25 samples. All 43 exported room records have confidence 0.8; three of those records are typed as corridors. | The scale score cannot rank room quality. Room counts should be compared by type and ownership before comparing totals. |

## Recommended engineering sequence

1. **Capture the segmentation boundary.** Add a debug view or dump of the interior-region IDs immediately before polygon generation. For a failing pair of neighboring offices, sample one interior point on each side of the detected divider. If the points already share a region, inspect the wall mask, endpoint joins and temporary closures at nearby openings. If they have different region IDs, trace their contours and exported polygons. Preserve the distinction between a temporary closure for segmentation and an open passage in collision geometry.
2. **Test the exported product.** Import the supplied synthetic case 08 as a fresh single floor and export it through the normal editor UI. Run the ownership checker below. In this fixture two badges in B3 share an owner; the badge in B4 has a different owner. No office polygon should absorb a corridor seed. If the synthetic passes, keep it as a regression guard and build a small synthetic reproducer for the first failing stage seen locally.
3. **Instrument door validation.** For each reported attachment error, capture the reason, door kind, candidate wall IDs, distances to jambs, and angle mismatch. Include the input and working coordinate scales. Test local passage through the intended opening and the two spaces it joins. Track single doors, paired doors and bare openings separately.
4. **Evaluate icons independently.** For a known elevator symbol, record whether a center was found, which class was assigned, and whether the editor created the intended vertical feature. Exercise the existing icon fixtures at native and scaled resolution. For staircases without a badge, use the separate tread/landing fixtures.
5. **Retest privately on the native input.** Use the local audit to compare exports from successive builds. Look for distinct office and bathroom ownership and sample actual traversals. A smaller largest polygon alone is not a pass criterion; a legitimate hall can also be large.

## Run the supplied tools

Both tools use Python 3 and the standard library.

Import `inputs/08_conference_crossroads.png` and save a fresh editor export. Run from this unpacked directory:

```sh
python check-room-ownership.py expected/08_conference_crossroads.json fixture-08-export.json
```

Exit code 0 means the targeted checks passed, 1 means an ownership or badge check failed, and 2 means incompatible input. The full export supports explicit room-type and badge-owner checks; the sanitized export supports geometric ownership and badge-class checks. The checker is specific to this synthetic fixture and does not exercise 3D collision.

For an aggregate comparison on a private export:

```sh
python audit-floor-export.py export.json
```

It reports counts, scale-estimate metadata, host-reference integrity, and the largest polygon's area and contents. Its output excludes identifiers, coordinates, OCR strings, and filenames. A sanitized geometry export itself still contains the layout. The ZIP contains the synthetic test and these findings, with neither private export included.

## Verification scope

The aggregate audit was run against both export formats. The ownership checker was tested with a passing synthetic sample in each format and with deliberate merged-region, incorrect badge-owner and unknown-class failures. The production importer and 3D world were not run in this review.

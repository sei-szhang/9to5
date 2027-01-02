# Opening and room-size acceptance tests

These nine synthetic inputs extend the existing suites. Start with 14; compare 15, 16 and 21 against that same control. The numbered rooms, open bay, and door locations remain fixed across those four images. Locations in the JSON are native PNG pixels from the upper left.

| Case | Rooms | Hinged doors | Leafless passages | Open bays | Test |
|---|---:|---:|---:|---:|---|
| 14 | 3 | 2 | 1 | 1 | Four frontages along one gallery. Two rooms have doors, one room has a passage, and one bay belongs to the gallery. |
| 15 | 3 | 2 | 1 | 1 | The white rim of a badge clips the tip of one door leaf. Its hinge, opposite jamb and traversable opening remain. |
| 16 | 3 | 2 | 1 | 1 | A translucent green fill tints the same leaf. The graphics change; its owner and connectivity remain. |
| 17 | 8 | 8 | 0 | 0 | Eight footprints from 34 × 41 to 430 × 282 px. All have one 16 px single-leaf opening. |
| 18 | 7 | 0 | 7 | 1 | Seven identical room footprints have leafless openings of 9, 12, 16, 24, 36, 64 and 90 px. The eighth frontage is completely open. |
| 19 | 4 | 3 | 1 | 1 | Two identifiers in one room, two neighboring rooms with separate doors, and two labels in a single open bay. |
| 20 | 10 | 7 | 3 | 2 | Interleave compact rooms, a conference room, paired leaves, open fronts and a clipped symbol along one concourse. |
| 21 | 3 | 2 | 1 | 1 | A badge instead obscures an uninterrupted wall segment near a true door. The covered segment blocks traversal. |
| 22 | 9 | 9 | 0 | 0 | Keep the room footprint fixed and test six single-leaf widths from 10 to 30 px and three paired widths from 26 to 44 px. |

**Contents:** [Expected output](#expected-output) · [Validation](#validation)

## Expected output

- Score the occupiable rooms separately from the gallery. A box-like bay with its entire front open remains part of the gallery even when shaded and labeled. A room with a wall across its front and two jambs around an unmarked opening remains selectable as a room. These are authored ground-truth assignments for the fixtures.
- Count a hinged opening once per jamb pair. The `passages` array contains traversable connections with zero leaves. The `open_bays` array instead describes continuous gallery floor. All three permit passage; they produce different segmentation and door records.
- Score the `label_owners` and `same_space_probes` independently of OCR text accuracy. Multiple labels may resolve to one room or to circulation. Compare ownership by image location if the editor assigns its own room IDs.
- Use `no_door_spans` to detect false door objects. For the collision expectation at a span, use `traversal_checks`; some spans are open, while the badge-covered wall in 21 is solid. The short crossing probes test local wall geometry with a point-sized agent and any door in its open state. Character radius and world-unit scale are separate inputs.
- Case 21 explicitly supplies the intended wall beneath the badge as ground truth. A parser that cannot disambiguate the occlusion can flag it for review. Record that separately from creating a false traversable doorway.
- These are controlled coverage samples, not an exhaustive survey of physical room dimensions or hardware types.

## Validation

Sealing all annotated door and leafless-passage intervals in a reference mask separates the declared room seeds from the gallery. Restoring each interval individually joins only its expected room to the gallery. Open-bay probes remain in the gallery throughout. For case 21 the verification mask first restores the known wall segment under the opaque icon. This is an input geometry check; independently test editor imports and exported-world collision.

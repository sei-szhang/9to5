# Synthetic floor extraction suite

Import each PNG at native size. The ten floor plans have invented layouts, identifiers and adjacencies. The Markdown specification contains the notation catalog, compact example and full scoring conventions. The raster input and editable SVG for each floor share a filename stem with its expected JSON.

| Case | Expected rooms | Circulation | Doors | Focus |
|---|---:|---:|---:|---|
| 01 · Splayed gallery | 2 | 1 | 2 | Diagonal wall openings and freely traversable shading |
| 02 · Corner lobby | 1 | 1 | 1 | Straight room partitions, one circular facade corner, and radial stair treads |
| 03 · Open hall with structural solids | 2 | 1 | 2 | Small real room alongside nine solid column or pier footprints |
| 04 · Offset flights and landing | 2 | 1 | 2 | Two stair flights sharing a landing |
| 05 · Stepped mezzanine and service core | 1 | 1 | 1 | Void, lift shafts, straight stair and pillars |
| 06 · Forked studio wing | 3 | 1 | 3 | Closely spaced office doors and paired studio leaves |
| 07 · Long office hall | 18 | 2 | 19 | Fourteen offices along a double-loaded hall with a cross-door |
| 08 · Conference crossroads | 6 | 3 | 9 | Three conference rooms, a two-entry conference room, and two restroom icons sharing one owner |
| 09 · Dogleg learning wing | 10 | 3 | 12 | Dogleg circulation, L-shaped bathroom and a neighboring office |
| 10 · Ring around a conference suite | 12 | 2 | 15 | Two corridor doors and a two-entry conference room provide multiple routes |

**Contents:** [How to score an import](#how-to-score-an-import) ·
[Whole-room and door checks on fixtures 07–10](#whole-room-and-door-checks-on-fixtures-0710)

## How to score an import

Each `expected/*.json` uses native image coordinates, with the origin at the upper left. The `rooms` and `open_areas` objects associate names with interior test points. Room totals above count the numbered rooms only. An editor may also list the shared circulation area as a space. Match locations and connections before comparing its totals.

- **Rooms and doors.** Each named room should select independently and connect to its listed open area at the specified jamb pair. In the playable world the door opening must permit traversal. Two leaves across one opening count as one door. Two openings on opposite sides of a partition count as two.
- **Open floor.** Points in each `same_space_probes` group should belong to one connected circulation space. A label, a change of shade or a dashed floor marking cannot divide it. The corner lobby has one circular exterior corner; its room partitions are straight.
- **Structural solids.** A `structures` bounding box describes the entire solid footprint. Its interior should be filled in 3D and block travel. It should have no selectable room, room label, door or walkable pocket. Keep an attached pier joined to the neighboring wall. Preserve the cross-section of freestanding pillars.
- **Stairs.** The `stairs` list gives a bounding box, visible run count and grouping. Match the assembly and visible runs; tread lines should not create individual walls, rooms or collision strips. A badge next to a flight does not add a second staircase. The images specify footprint and tread notation; floor-to-floor height and exact riser dimensions are unspecified.
- **Other closed outlines.** A `voids` footprint has no walkable slab. A `shafts` footprint is a lift shaft with no occupiable room. A pillar has solid building material throughout its footprint. All three can look like closed loops in a raster. Use the symbols and context to distinguish them. The elevator badge indicates the lift bank; the drawing supplies no individual landing-door locations.
- **Failure reporting.** Record fixture, expected object/point, observed object and stage (2D extraction, 3D mesh or collision). For example, selecting a pillar as a room and walking through a pillar that was classified correctly are separate failures. Total wall segments are diagnostic only.

## Whole-room and door checks on fixtures 07–10

- `spaces` gives the type, interior seed and full footprint for each space. Each footprint is the union of its axis-aligned rectangles in [left, top, right, bottom] order. `bathroom_probes` samples remote parts of the enclosure. Every probe and badge owner must resolve to the same bathroom. The large fixtures have eight bathrooms and nine restroom badges.
- Each door has two endpoints and native-pixel jambs. Its `kind` identifies room access or corridor-to-corridor travel. Keep the opening usable in the rendered world even when using a temporary closure to segment rooms.
- For fixture 07, closing the corridor door disconnects the east and west sections. In fixture 10, closing one corridor door leaves the other corridor route available. When both close, the conference room still supplies a route if its two doors remain open.
- Use `checks` for additional case-specific assertions. Compare local passage at each jamb pair separately from overall graph reachability.

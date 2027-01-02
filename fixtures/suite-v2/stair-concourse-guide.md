# Stair enclosures, open concourses and dense service banks

Import the PNG for each case. Match its spaces, door connections and local geometry to its expected JSON. Units are native image pixels from the upper left. All layouts and identifiers in these cases are synthetic.

| Case | Occupied rooms | Circulation spaces | Stair enclosures | Stair assemblies | All doors | Stair-access doors | Solid columns or piers | Shafts |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Single flight behind doors | 1 | 1 | 1 | 1 | 3 | 2 | 1 | 0 |
| Enclosed offset flights and vestibule | 1 | 2 | 1 | 1 | 3 | 1 | 1 | 0 |
| Open concourse with rounded facade | 2 | 1 | 0 | 0 | 2 | 0 | 4 | 0 |
| Dense room banks and closed footprints | 35 | 1 | 0 | 0 | 35 | 0 | 9 | 3 |
| Full floor with stairs, open concourse and compact rooms | 32 | 1 | 2 | 2 | 36 | 3 | 8 | 3 |
| Tall lobby with upper gallery and lower stair | 2 | 1 | 2 | 2 | 4 | 2 | 6 | 0 |

**Contents:** [Acceptance checks](#acceptance-checks) · [Ground-truth fields](#ground-truth-fields)

## Acceptance checks

**23 · Single flight behind doors.** A single-leaf entrance and a paired-leaf entrance serve one walled stair enclosure. Both doors should reach its landing. The stair icon and tread field describe one vertical circulation feature.

**24 · Offset flights and vestibule.** Follow Hall → Vestibule → Stair B. The first doorway ends in the vestibule; the second ends in the stair enclosure. Detect one stair assembly from two offset runs with perpendicular tread directions and a shared landing. This case supplies no stair badge.

**25 · Open concourse.** Follow the continuous hall around the two free ends of the curved partition. The facade is a closed exterior boundary. The interior curved stroke has two free ends. The partial straight walls, counter outline and columns sit within one circulation space. Check both the blocked crossing and the two passable bypass segments.

**26 · Dense service bank.** Two banks of sixteen compact rooms share an aisle. Three more rooms include a utility room, a 32 × 26 px enclosure with a real doorway, and a clipped-corner room. Some solid piers have exactly the same 32 × 26 px footprint as the small room. Nine structural solids and three X-marked shafts block travel; they produce no occupiable spaces. Report missed rooms and false enclosures separately.

**27 · Mixed gallery floor.** A 1512 × 972 floor combines 30 compact rooms, a conference room, one whole-room bathroom, two separate stair enclosures, a concave facade corner and an open-ended curved partition. Match 36 door openings by position and endpoints, including three into stairs. The two stair assemblies have separate identities even if a parser uses a single object class for vertical circulation.

**28 · Tall lobby section.** Trace the same open hall from its upper gallery through the wide, unmarked connection to the lower landing area. Partial counter walls and repeated columns must preserve this route. The two stair enclosures have different footprints and separate doors off the hall. Score straight walls as straight and the two localized rounded features as smooth curves.

## Ground-truth fields

`rooms` counts occupiable rooms. `spaces` additionally includes circulation and typed stair enclosures. A stair enclosure may be stored as a typed room in the app; match by footprint, owner and function before comparing summary totals. Report both the enclosure and its stair assembly, with no duplicate ordinary room. Each `stairs` object lists its enclosing space, tread-run footprints and a landing point. Each access door lists its jambs, leaf count and endpoint spaces. Traffic through the open doorway should reach the landing without crossing an enclosure wall. Floor heights, exact risers and destination floors are unspecified.

`same_space_probes` identifies points that share the continuous hall. `wall_crossings` specifies direct segments that must collide; `open_routes` specifies short segments that must stay clear. `structures` defines the full solid footprint, including the white interior of an outlined pier. `shafts` describes closed service footprints. Furniture, treads, shaft outlines and labels do not establish extra room identities.

For these six PNGs the reference check sealed all listed doors, confirmed separate seeds for each declared space, and reopened each door individually to verify the two spaces it connected. It also checked stair landing membership, dense solid/shaft separation, and the marked crossings and bypasses. Test pathfinding, 3D meshing and collision in the editor itself.

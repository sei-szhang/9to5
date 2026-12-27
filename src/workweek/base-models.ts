/**
 * The base library of models every world can use in place of a file of its own (SCR-2200): a
 * furnishing says `"modelKey": "base-<name>"`, and may mix a `tint` of its own into the colors.
 * The files are src/game/props/base/<name>.glb. Each entry lists the model's palettes.
 */
const WARM_COOL: readonly string[] = ["warm", "cool"];
const PLAIN: readonly string[] = [];

/** The base library: model key to the palettes of the model. */
export const BASE_MODELS: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries({
    bench: PLAIN,
    bookcase: PLAIN,
    bunting: PLAIN,
    chair: WARM_COOL,
    "conference-table": WARM_COOL,
    copier: PLAIN,
    crates: PLAIN,
    desk: WARM_COOL,
    "desk-computer": WARM_COOL,
    "drawing-table": PLAIN,
    "glass-case": PLAIN,
    "parcel-shelf": PLAIN,
    planter: PLAIN,
    "reception-desk": PLAIN,
    refrigerator: WARM_COOL,
    sofa: PLAIN,
    toilet: WARM_COOL,
    "wall-cabinet": PLAIN,
    "water-fountain": WARM_COOL,
    workbench: PLAIN,
  }).map(([name, palettes]) => [`base-${name}`, palettes]),
);

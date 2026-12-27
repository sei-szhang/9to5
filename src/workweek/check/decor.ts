import { type WorldFiles } from "../types";
import { GAME_PROP_KEYS } from "../object-tasks";
import { BASE_MODELS } from "../base-models";
import { collectiblesOf } from "../collectibles";
import { duplicates, key, space, type Out, type PlanIndex } from "./shared";

/** What `days` on a furnishing asks for (SCR-1062). */
const DAYS_ON_FURNISHING =
  'Only a furnishing that is not solid, no starting point and used by no task can have "days".';

function checkFurnishingDays(f: WorldFiles, out: Out): void {
  const solid = new Set(f.furnishingBank.definitions.filter((d) => d.solid).map((d) => d.id));
  const bound = new Set(f.setup.objectBindings.map((b) => b.placementId));
  for (const p of f.furnishingLayout.placements)
    if (p.days && (solid.has(p.furnishingId) || p.canStart || bound.has(p.id)))
      out.push({ file: f.setup.files.furnishingLayout, id: p.id, message: DAYS_ON_FURNISHING });
}

/**
 * A "game-" model key names one of the built-in props (SCR-1051), a "base-" one a model of the base
 * library, which alone can take a tint (SCR-2200).
 */
function checkGameModels(f: WorldFiles, out: Out): void {
  const file = f.setup.files.furnishingBank;
  for (const d of f.furnishingBank.definitions)
    if (d.modelKey?.startsWith("game-") && !GAME_PROP_KEYS.includes(d.modelKey))
      out.push({ file, id: d.id, message: `Unknown game model "${d.modelKey}".` });
  for (const d of f.furnishingBank.definitions) {
    if (d.modelKey?.startsWith("base-") && !BASE_MODELS.has(d.modelKey))
      out.push({ file, id: d.id, message: `Unknown base model "${d.modelKey}".` });
    if (d.tint !== undefined && !BASE_MODELS.has(d.modelKey ?? ""))
      out.push({ file, id: d.id, message: "A tint needs a base library model." });
  }
}

/** Problems of the furnishing layout. */
export function checkLayout(
  f: WorldFiles,
  plan: PlanIndex,
  out: Out,
  computerOptional: boolean,
): void {
  const file = f.setup.files.furnishingLayout;
  const bankFile = f.setup.files.furnishingBank;
  checkFurnishingDays(f, out);
  if (f.furnishingLayout.buildingId !== plan.buildingId) {
    out.push({
      file,
      id: f.furnishingLayout.buildingId,
      message: "The layout's building id differs from the plan's.",
    });
  }
  duplicates(
    bankFile,
    f.furnishingBank.definitions.map((d) => d.id),
    "furnishing",
    out,
  );
  checkGameModels(f, out);
  for (const d of f.furnishingBank.definitions)
    if (d.assetPath !== undefined && d.modelKey !== undefined) {
      out.push({
        file: bankFile,
        id: d.id,
        message: "Give an asset path or a model key, not both.",
      });
    }
  const defs = new Map(f.furnishingBank.definitions.map((d) => [d.id, d]));
  duplicates(
    file,
    f.furnishingLayout.placements.map((p) => p.id),
    "placement",
    out,
  );
  for (const p of f.furnishingLayout.placements) {
    const def = defs.get(p.furnishingId);
    if (!def) out.push({ file, id: p.id, message: `Unknown furnishing "${p.furnishingId}".` });
    if ((p.at === undefined) === (p.atPct === undefined)) {
      out.push({ file, id: p.id, message: "Give exactly one of at and atPct." });
    }
    if (
      p.paletteId !== undefined &&
      def &&
      def.assetPath === undefined &&
      !BASE_MODELS.has(def.modelKey ?? "")
    ) {
      out.push({ file, id: p.id, message: "A palette needs a furnishing with a GLB asset." });
    }
    space(plan, file, p.id, p.floorId, p.spaceId, out);
  }
  if (
    !computerOptional &&
    !f.furnishingLayout.placements.some(
      (p) => p.canStart && defs.get(p.furnishingId)?.kind === "workstation",
    )
  ) {
    out.push({ file, id: undefined, message: "No placement is a workstation marked canStart." });
  }
}

/** Problems of wall and floor finishes. */
export function checkFinishes(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const fin = f.finishes;
  if (!fin) return;
  const file = "building-finishes.json";
  if (fin.buildingId !== plan.buildingId) {
    out.push({
      file,
      id: fin.buildingId,
      message: "The finishes' building id differs from the plan's.",
    });
  }
  const presets = new Set((f.decorationBank?.presets ?? []).map((p) => p.id));
  const preset = (id: string | undefined, at: string): void => {
    if (id !== undefined && !presets.has(id))
      out.push({ file, id: at, message: `Unknown preset "${id}".` });
  };
  preset(fin.defaultPresetId, "defaultPresetId");
  const overrides = fin.roomOverrides ?? [];
  duplicates(
    file,
    overrides.map((o) => key(o.floorId, o.spaceId)),
    "room override",
    out,
  );
  for (const o of overrides) {
    space(plan, file, o.spaceId, o.floorId, o.spaceId, out);
    preset(o.presetId, o.spaceId);
  }
  const windows = fin.windows ?? [];
  duplicates(
    file,
    windows.map((w) => w.id),
    "window",
    out,
  );
  for (const w of windows) space(plan, file, w.id, w.floorId, w.spaceId, out);
  const doorColors = fin.doorColors ?? [];
  duplicates(
    file,
    doorColors.map((d) => d.connectionId),
    "door color",
    out,
  );
  for (const d of doorColors) {
    const kind = plan.kinds.get(d.connectionId);
    if (kind === undefined) out.push({ file, id: d.connectionId, message: "Unknown door." });
    else if (kind === "opening" || kind === "elevator-door")
      out.push({ file, id: d.connectionId, message: "Only a door with a leaf can have a color." });
  }
}

/** Problems of wall pictures. */
export function checkPictures(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const layout = f.pictures;
  const images = f.imageBank?.images ?? [];
  duplicates(
    f.setup.files.imageBank ?? "",
    images.map((i) => i.id),
    "image",
    out,
  );
  const file = f.setup.files.pictures;
  if (!layout || file === undefined) return;
  if (layout.buildingId !== plan.buildingId) {
    out.push({
      file,
      id: layout.buildingId,
      message: "The pictures' building id differs from the plan's.",
    });
  }
  const known = new Set(images.map((i) => i.id));
  const logo = layout.desktopImageId;
  if (logo !== undefined && !known.has(logo))
    out.push({ file, id: "desktopImageId", message: `Unknown image "${logo}".` });
  duplicates(
    file,
    layout.pictures.map((p) => p.id),
    "picture",
    out,
  );
  for (const p of layout.pictures) {
    space(plan, file, p.id, p.floorId, p.spaceId, out);
    if (!known.has(p.imageId))
      out.push({ file, id: p.id, message: `Unknown image "${p.imageId}".` });
    if (p.on === "wall" && !p.side)
      out.push({ file, id: p.id, message: 'A picture on a wall needs a "side".' });
    if (p.at && p.atPct)
      out.push({ file, id: p.id, message: 'Give only one of "at" and "atPct".' });
  }
}

/** Collectibles (SCR-1070): unique ids, rooms of the plan, pictures of the image bank. */
export function checkCollectibles(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const images = new Set((f.imageBank?.images ?? []).map((i) => i.id));
  const items = f.taskBank.tasks.flatMap((t) =>
    t.activity.type === "fetch" && t.activity.itemImageId !== undefined
      ? [{ id: t.id, image: t.activity.itemImageId }]
      : [],
  );
  for (const i of items)
    if (!images.has(i.image))
      out.push({
        file: f.setup.files.taskBank,
        id: i.id,
        message: `Unknown image "${i.image}".`,
      });
  const file = f.setup.files.collectibles;
  const config = f.collectibles;
  if (!config || file === undefined) return;
  duplicates(
    file,
    config.sets.map((s) => s.id),
    "collectible set",
    out,
  );
  duplicates(
    file,
    collectiblesOf(config).map((i) => i.id),
    "collectible",
    out,
  );
  for (const c of collectiblesOf(config)) {
    space(plan, file, c.id, c.floorId, c.spaceId, out);
    if (!images.has(c.imageId))
      out.push({ file, id: c.id, message: `Unknown image "${c.imageId}".` });
    if (c.at && c.atPct)
      out.push({ file, id: c.id, message: 'Give only one of "at" and "atPct".' });
  }
}

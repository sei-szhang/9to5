/**
 * The edits of the Decor visual editor as pure functions on the JSON documents, so the fields it
 * does not show are kept.
 */
import { parseObject, takenIdProblem, toText } from "./character-doc";

/** The two colors of a finish. */
export type ColorKey = "floorColor" | "wallColor";

/** A finish as the decoration bank writes it: every field may be missing or half-typed. */
export interface Preset {
  readonly id?: string;
  readonly label?: string;
  readonly floorColor?: string;
  readonly wallColor?: string;
}

/** The parts of a decoration bank the editor reads. */
export interface DecorDoc {
  readonly presets: readonly Preset[];
}

/** The fields of a finishes file that name a finish: at the top, and in each scenario's part. */
interface Part {
  readonly defaultPresetId?: string;
  readonly roomOverrides?: readonly { readonly presetId?: string }[];
}

interface Finishes extends Part {
  readonly scenarios?: Readonly<Record<string, Part>>;
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The bank when its text is JSON with a list of finishes, else undefined. */
export function parseDecorDoc(text: string | undefined): DecorDoc | undefined {
  const doc = parseObject(text);
  return Array.isArray(doc?.presets) && doc.presets.every(isObject)
    ? (doc as unknown as DecorDoc)
    : undefined;
}

/** `presets[index]` replaced. */
export function withPreset(doc: DecorDoc, index: number, next: Preset): DecorDoc {
  return { ...doc, presets: doc.presets.map((p, i) => (i === index ? next : p)) };
}

/** A color set, or taken out so that the finish leaves that surface alone. */
export function withColor(p: Preset, key: ColorKey, value: string | undefined): Preset {
  if (value !== undefined) return { ...p, [key]: value };
  return Object.fromEntries(Object.entries(p).filter(([k]) => k !== key));
}

/** A copy of `from` (or a plain finish) added at the end, under an id nobody has. */
export function addPreset(doc: DecorDoc, from?: Preset): DecorDoc {
  const base = from ? `${from.id ?? "finish"}-copy` : "new-finish";
  const taken = new Set(doc.presets.map((p) => p.id));
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${String(n)}`;
  const next: Preset = from
    ? { ...from, id, label: `${from.label ?? ""} copy`.trim().slice(0, 80) }
    : { id, label: "New finish", floorColor: "#c9ced6", wallColor: "#f2f1ed" };
  return { ...doc, presets: [...doc.presets, next] };
}

/** The bank without `presets[index]`. */
export function removePreset(doc: DecorDoc, index: number): DecorDoc {
  return { ...doc, presets: doc.presets.filter((_, i) => i !== index) };
}

/** Why `id` cannot be the id of `presets[index]`, or undefined when it can. */
export function presetIdProblem(doc: DecorDoc, index: number, id: string): string | undefined {
  return takenIdProblem(doc.presets, index, id, "finish");
}

type Override = NonNullable<Finishes["roomOverrides"]>[number];

/** The room overrides of a part of a finishes file that may be half-typed. */
function overridesOf(doc: Part): readonly Override[] {
  const list: unknown = doc.roomOverrides;
  return Array.isArray(list) ? (list as unknown[]).filter(isObject) : [];
}

/** The defaults and every scenario's own part. */
function partsOf(doc: Finishes | undefined): readonly Part[] {
  if (!doc) return [];
  const own: unknown = doc.scenarios;
  return [doc, ...(isObject(own) ? Object.values(own).filter(isObject) : [])];
}

/** Where the world's finishes files use a finish. */
export function presetUses(
  finishes: readonly (string | undefined)[],
  id: string,
): { readonly isDefault: boolean; readonly rooms: number } {
  const parts = finishes.flatMap((t) => partsOf(parseObject(t)));
  return {
    isDefault: parts.some((d) => d.defaultPresetId === id),
    rooms: parts.flatMap(overridesOf).filter((o) => o.presetId === id).length,
  };
}

/** One part with the finish `from` called `to`. */
function renamedIn<T extends Part>(part: T, from: string, to: string): T {
  const rooms = overridesOf(part).some((o) => o.presetId === from)
    ? {
        roomOverrides: overridesOf(part).map((o) =>
          o.presetId === from ? { ...o, presetId: to } : o,
        ),
      }
    : {};
  const def = part.defaultPresetId === from ? { defaultPresetId: to } : {};
  return { ...part, ...def, ...rooms };
}

/** The finishes files as they read once the finish `from` is called `to`; only those that change. */
export function renamePreset(
  texts: ReadonlyMap<string, string>,
  finishes: readonly string[],
  from: string,
  to: string,
): [string, string][] {
  return finishes.flatMap((name): [string, string][] => {
    const text = texts.get(name);
    const doc = parseObject(text) as Finishes | undefined;
    const used = presetUses([text], from);
    if (!doc || (!used.isDefault && used.rooms === 0)) return [];
    const own: unknown = doc.scenarios;
    const scenarios = isObject(own)
      ? {
          scenarios: Object.fromEntries(
            Object.entries(own).map(([id, p]) => [id, isObject(p) ? renamedIn(p, from, to) : p]),
          ),
        }
      : {};
    return [[name, toText({ ...renamedIn(doc, from, to), ...scenarios })]];
  });
}

/** The colors the game shows for a finish: its own, else the default finish's, else these. */
export function shownColors(
  doc: DecorDoc,
  preset: Preset,
  finishes: readonly (string | undefined)[],
  game: { readonly floor: string; readonly wall: string },
): { floor: string; wall: string } {
  const defaultId = finishes
    .map((t) => (parseObject(t) as Finishes | undefined)?.defaultPresetId)
    .find((id) => id !== undefined);
  const base = doc.presets.find((p) => p.id === defaultId);
  const color = (v: string | undefined): string | undefined =>
    v !== undefined && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined;
  return {
    floor: color(preset.floorColor) ?? color(base?.floorColor) ?? game.floor,
    wall: color(preset.wallColor) ?? color(base?.wallColor) ?? game.wall,
  };
}

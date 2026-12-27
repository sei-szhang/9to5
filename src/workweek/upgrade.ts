/**
 * Upgrades a world folder of the older format to blueprint version 3 and the world files that go
 * with it (SCR-1740, SCR-1741, SCR-1830, SCR-2090). Works on file texts, so the World Editor and
 * `tools/upgrade-world.mjs` convert the same way.
 */

/** A parsed JSON file, read loosely: an old file does not match today's schemas. */
type Doc = Record<string, unknown>;

/** The parts of the old and new files that the upgrade reads. */
interface Space {
  readonly label?: string;
  readonly name?: string;
}
interface Floor {
  readonly name: string;
  readonly spaces: readonly (Space & Doc)[];
}
interface Blueprint extends Doc {
  readonly building: Doc & { readonly name: string };
  readonly floors: readonly (Floor & Doc)[];
  readonly connectors?: readonly (Doc & { readonly name: string })[];
}
interface Scenario {
  readonly id: string;
  readonly config: Record<string, string>;
}
interface Library extends Record<string, unknown> {
  dialogueBank?: string;
  questionBank?: string;
  socialQuestionBank?: string;
  puzzleBanks?: readonly { readonly file: string }[];
}
interface People {
  readonly people?: readonly { socialCapital?: unknown; readonly person?: { face?: unknown } }[];
  readonly personalities?: readonly { socialCapital?: unknown }[];
  readonly characters?: readonly { readonly person?: { face?: unknown } }[];
}

const SIMPLE_NAMES: Readonly<Record<string, string>> = {
  "9to5-world": "Package",
  "9to5-blueprint": "Blueprint",
  "9to5-furnishing-bank": "Objects",
  "9to5-decoration-bank": "Decor",
  "9to5-image-bank": "Images",
  "9to5-audio-bank": "Audio",
  "9to5-people-bank": "People",
  "9to5-dialogue-bank": "Dialogue",
  "9to5-question-bank": "Questions",
  "9to5-task-bank": "Tasks",
  "9to5-schedule-bank": "Events",
  "9to5-trivia-bank": "Trivia",
  "9to5-setup": "NPCs",
  "9to5-furnishing-layout": "Furnishings",
  "9to5-player-schedule-setup": "Schedule",
  "9to5-gameplay-rules": "Rules",
  "9to5-building-finishes": "Finishes",
  "9to5-picture-layout": "Pictures",
  "9to5-sound-layout": "Sounds",
  "9to5-access": "Access",
  "9to5-collectibles": "Collectibles",
  "9to5-perks": "Perks",
  "9to5-endings": "Endings",
  "9to5-characters": "Characters",
  "9to5-scenarios": "Scenarios",
};

const GAME_NAMES: Readonly<Record<string, string>> = {
  "sudoku-4x4": "Sudoku 4×4",
  "sudoku-6x6": "Sudoku 6×6",
  "inbox-sort": "Inbox Sort",
  "cable-connect": "Cable Connect",
  "stapler-timing": "Stapler Timing",
  "spreadsheet-sum": "Spreadsheet Sum",
  "meeting-memory": "Meeting Memory",
  "copier-jam": "Copier Jam",
  "coffee-run": "Coffee Run",
  "spot-the-typo": "Spot the Typo",
  "calendar-tetris": "Calendar Tetris",
};

/** The fields a scenario may replace in each element that a world has one of. */
const SHARED: Readonly<Record<string, readonly string[]>> = {
  access: ["doors", "floors"],
  playerSchedule: ["days"],
  sounds: ["mood", "music", "effects", "greetings"],
};
const EMPTY: Readonly<Record<string, unknown>> = {
  doors: [],
  floors: [],
  music: {},
  effects: [],
  greetings: { voices: [] },
  mood: "",
};

const MINOR = new Set(["a", "an", "and", "at", "for", "in", "of", "on", "or", "the", "to", "with"]);

/** "welcome and making" → "Welcome and Making"; words with capitals of their own stay. */
function titleCase(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((w, i) =>
      (i > 0 && MINOR.has(w.toLowerCase())) || /\p{Lu}/u.test(w)
        ? w
        : w.replace(/\p{L}/u, (c) => c.toUpperCase()),
    )
    .join(" ");
}

/** A name without the words of the room number it repeats: "West office 101" → "West office". */
function without(name: string, label: string): string {
  const words = (s: string): string[] => s.trim().toLowerCase().split(/\s+/);
  const drop = words(label);
  const all = name.trim().split(/\s+/);
  const at = words(name).findIndex((_, i, w) => drop.every((d, k) => w[i + k] === d));
  if (at >= 0) all.splice(at, drop.length);
  return all.join(" ");
}

/** A room's one label and optional description from the old number-like label and name. */
function roomWords({ label, name }: Space): Doc {
  if (label === undefined || !/\d/.test(label)) return { label: titleCase(name ?? label ?? "") };
  const rest = titleCase(without(name ?? "", label));
  return { label, ...(rest ? { description: rest } : {}) };
}

/** "Floor 1: welcome and making" → label "Floor 1", description "Welcome and Making". */
function floorWords(name: string): Doc {
  const [, label = name, rest] = /^([^:]+?)\s*(?::\s*(.*))?$/.exec(name) ?? [];
  return { label: titleCase(label), ...(rest ? { description: titleCase(rest) } : {}) };
}

/** `object` with `key` replaced, where it stood, by the entries of `value`. */
const replaceKeys = (object: object, keys: readonly string[], value: Doc): Doc => {
  const out: Doc = {};
  let put = false;
  for (const [k, v] of Object.entries(object)) {
    if (!keys.includes(k)) out[k] = v;
    else if (!put) {
      Object.assign(out, value);
      put = true;
    }
  }
  return put ? out : { ...out, ...value };
};

/** `doc` with `simplename` after its version. */
function named(doc: Doc): Doc {
  if (typeof doc.simplename === "string") return doc;
  const simplename =
    doc.format === "9to5-puzzle-bank"
      ? (GAME_NAMES[String(doc.gameType)] ?? String(doc.gameType))
      : SIMPLE_NAMES[String(doc.format)];
  if (!simplename) return doc;
  const out: Doc = {};
  for (const [k, v] of Object.entries(doc)) {
    out[k] = v;
    if (k === "version") out.simplename = simplename;
  }
  return out;
}

function upgradeBlueprint(source: Doc): Doc {
  if (source.format !== "9to5-blueprint" || source.version !== 2) return named(source);
  const doc = source as Blueprint;
  return named({
    ...doc,
    version: 3,
    building: { ...doc.building, name: titleCase(doc.building.name) },
    floors: doc.floors.map((floor) => ({
      ...replaceKeys(floor, ["name"], floorWords(floor.name)),
      spaces: floor.spaces.map((s) => replaceKeys(s, ["label", "name"], roomWords(s))),
    })),
    ...(doc.connectors
      ? { connectors: doc.connectors.map((c) => ({ ...c, name: titleCase(c.name) })) }
      : {}),
  });
}

/** A world's files by path, and what the upgrade did to them. */
function files(source: ReadonlyMap<string, string>) {
  const changed = new Map<string, string>();
  const removed = new Set<string>();
  const current = (path: string): string | undefined =>
    removed.has(path) ? undefined : (changed.get(path) ?? source.get(path));
  return {
    read(path: string): Doc {
      const text = current(path);
      if (text === undefined) throw new Error(`${path} is missing.`);
      try {
        return JSON.parse(text) as Doc;
      } catch {
        throw new Error(`${path} is not valid JSON.`);
      }
    },
    write(path: string, doc: Doc): void {
      const before = current(path);
      const text = render(before, doc);
      removed.delete(path);
      if (text !== before) changed.set(path, text);
    },
    has: (path: string): boolean => current(path) !== undefined,
    remove(path: string): void {
      changed.delete(path);
      removed.add(path);
    },
    result: () => ({ changed, removed: [...removed] }),
  };
}

type Files = ReturnType<typeof files>;

function render(before: string | undefined, doc: Doc): string {
  const { simplename, ...rest } = doc;
  if (before !== undefined) {
    const old = JSON.parse(before) as Doc;
    if (same(old, doc)) return before;
    if (!("simplename" in old) && same(old, rest)) {
      const line = /^([ \t]*)"version":[ \t]*\d+,?/m;
      if (line.test(before))
        return before.replace(line, (all: string, indent: string) => {
          const comma = all.endsWith(",") ? "" : ",";
          return `${all}${comma}\n${indent}"simplename": ${JSON.stringify(simplename)},`;
        });
    }
  }
  let text = JSON.stringify(doc, null, 2);
  if (before !== undefined && /\[-?[\d.]+, -?[\d.]+\]/.test(before))
    text = text.replace(/\[\s*(-?[\d.e+-]+),\s*(-?[\d.e+-]+)\s*\]/g, "[$1, $2]");
  return `${text}\n`;
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** One Access, Schedule and Sounds file: what a scenario had of its own moves inside it. */
function mergeShared(io: Files, scenarios: readonly Scenario[]): void {
  for (const [key, fields] of Object.entries(SHARED)) {
    const paths = [...new Set(scenarios.flatMap((s) => s.config[key] ?? []))];
    const [first, ...others] = paths;
    if (first === undefined || others.length === 0) continue;
    const base = io.read(first);
    const own: Doc = {};
    for (const scenario of scenarios) {
      const path = scenario.config[key];
      if (path === undefined || path === first) continue;
      const doc = io.read(path);
      own[scenario.id] = Object.fromEntries(
        fields.filter((f) => !same(base[f], doc[f])).map((f) => [f, doc[f] ?? EMPTY[f]]),
      );
      scenario.config[key] = first;
    }
    io.write(first, { ...base, scenarios: { ...(base.scenarios as Doc | undefined), ...own } });
    for (const path of others) io.remove(path);
  }
}

/** The social questions and the dialogue bank's prompts as one question bank. */
function mergeQuestions(io: Files, world: Doc): void {
  const library = world.library as Library | undefined;
  if (!library || library.questionBank || !library.dialogueBank) return;
  const dialogue = io.read(library.dialogueBank);
  const social = library.socialQuestionBank ? io.read(library.socialQuestionBank) : undefined;
  const { prompts = [], ...rest } = dialogue as Doc & { prompts?: unknown[] };
  if (prompts.length === 0 && !social) {
    io.write(library.dialogueBank, named(rest));
    delete library.socialQuestionBank;
    return;
  }
  const path = library.dialogueBank.replace(/[^/]*$/, "question-bank.json");
  io.write(
    path,
    named({
      format: "9to5-question-bank",
      version: 1,
      id: ((social?.id ?? dialogue.id ?? "questions") as string).replace(
        /social-question|dialogue/,
        "question",
      ),
      reputation: prompts,
      social: social?.questions ?? [],
    }),
  );
  io.write(library.dialogueBank, named(rest));
  if (library.socialQuestionBank && library.socialQuestionBank !== path)
    io.remove(library.socialQuestionBank);
  world.library = replaceKeys(library, ["socialQuestionBank"], { questionBank: path });
}

/** NPCs have no face or social ranges of their own any more, and types none either (SCR-1830). */
function trimPeople(source: Doc): Doc {
  const doc = source as People;
  for (const p of doc.people ?? []) {
    delete p.socialCapital;
    delete p.person?.face;
  }
  for (const t of doc.personalities ?? []) delete t.socialCapital;
  for (const c of doc.characters ?? []) delete c.person?.face;
  return source;
}

function upgradeWorld(io: Files, packageName: string): void {
  const world = io.read(packageName);
  const blueprint = String(world.blueprint);
  if (io.has(blueprint)) io.write(blueprint, upgradeBlueprint(io.read(blueprint)));
  const scenarios =
    typeof world.scenarios === "string"
      ? (io.read(world.scenarios) as Doc & { scenarios: readonly Scenario[] })
      : undefined;
  if (scenarios) mergeShared(io, scenarios.scenarios);
  // The hint cooldown is one for every scenario (SCR-2090).
  for (const s of scenarios?.scenarios ?? [])
    delete (s as { helpCooldownHours?: unknown }).helpCooldownHours;
  mergeQuestions(io, world);
  const paths = new Set([
    world.characters as string | undefined,
    ...Object.entries((world.library ?? {}) as Library).flatMap(([k, v]) =>
      k === "puzzleBanks"
        ? (v as readonly { readonly file: string }[]).map((p) => p.file)
        : (v as string),
    ),
    ...(scenarios?.scenarios ?? []).flatMap((s) => Object.values(s.config)),
  ]);
  for (const path of paths)
    if (path !== undefined && io.has(path)) io.write(path, named(trimPeople(io.read(path))));
  if (scenarios) io.write(world.scenarios as string, named(scenarios));
  io.write(packageName, named(world));
}

/** What an upgrade changes: new texts of files, and files that are gone. */
export interface Upgrade {
  readonly changed: ReadonlyMap<string, string>;
  readonly removed: readonly string[];
}

/** The upgrade of one world folder's texts; `packageName` is its `.world` file. */
export function upgradeWorldFiles(
  packageName: string,
  texts: ReadonlyMap<string, string>,
): Upgrade {
  const io = files(texts);
  upgradeWorld(io, packageName);
  return io.result();
}

/** The upgrade of a blueprint file that stands alone, as text. */
export function upgradeBlueprintText(text: string): string {
  return render(text, upgradeBlueprint(JSON.parse(text) as Doc));
}

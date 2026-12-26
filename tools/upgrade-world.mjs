// One-time upgrade of a world folder to blueprint version 3 and the world files that go with it
// (SCR-1740, SCR-1741). Rewrites the files in place, so run it on a copy.
//
//   node tools/upgrade-world.mjs <world folder | blueprint.json> ...
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SIMPLE_NAMES = {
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

const GAME_NAMES = {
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
const SHARED = {
  access: ["doors", "floors"],
  playerSchedule: ["days"],
  sounds: ["mood", "music", "effects", "greetings"],
};
const EMPTY = {
  doors: [],
  floors: [],
  music: {},
  effects: [],
  greetings: { voices: [] },
  mood: "",
};

const MINOR = new Set(["a", "an", "and", "at", "for", "in", "of", "on", "or", "the", "to", "with"]);

/** "welcome and making" → "Welcome and Making"; words with capitals of their own stay. */
export function titleCase(text) {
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
function without(name, label) {
  const words = (s) => s.trim().toLowerCase().split(/\s+/);
  const drop = words(label);
  const all = name.trim().split(/\s+/);
  const at = words(name).findIndex((_, i, w) => drop.every((d, k) => w[i + k] === d));
  if (at >= 0) all.splice(at, drop.length);
  return all.join(" ");
}

/** A room's one label and optional description from the old number-like label and name. */
function roomWords({ label, name }) {
  if (label === undefined || !/\d/.test(label)) return { label: titleCase(name ?? label) };
  const rest = titleCase(without(name ?? "", label));
  return { label, ...(rest ? { description: rest } : {}) };
}

/** "Floor 1: welcome and making" → label "Floor 1", description "Welcome and Making". */
function floorWords(name) {
  const [, label, rest] = /^([^:]+?)\s*(?::\s*(.*))?$/.exec(name) ?? [undefined, name, undefined];
  return { label: titleCase(label), ...(rest ? { description: titleCase(rest) } : {}) };
}

/** `object` with `key` replaced, where it stood, by the entries of `value`. */
const replaceKeys = (object, keys, value) => {
  const out = {};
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
function named(doc) {
  if (typeof doc.simplename === "string") return doc;
  const simplename =
    doc.format === "9to5-puzzle-bank"
      ? (GAME_NAMES[doc.gameType] ?? doc.gameType)
      : SIMPLE_NAMES[doc.format];
  if (!simplename) return doc;
  const out = {};
  for (const [k, v] of Object.entries(doc)) {
    out[k] = v;
    if (k === "version") out.simplename = simplename;
  }
  return out;
}

export function upgradeBlueprint(doc) {
  if (doc.format !== "9to5-blueprint" || doc.version !== 2) return named(doc);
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

/** Reads and writes JSON. A file that only gains its `simplename` keeps its own text. */
function files(dir) {
  const texts = new Map();
  return {
    read(path) {
      const text = readFileSync(join(dir, path), "utf8");
      texts.set(path, text);
      return JSON.parse(text);
    },
    write(path, doc) {
      writeFileSync(join(dir, path), render(texts.get(path), doc));
    },
    has: (path) => existsSync(join(dir, path)),
    remove: (path) => rmSync(join(dir, path)),
  };
}

function render(before, doc) {
  const { simplename, ...rest } = doc;
  if (before !== undefined) {
    const old = JSON.parse(before);
    if (same(old, doc)) return before;
    if (!("simplename" in old) && same(old, rest)) {
      const line = /^([ \t]*)"version":[ \t]*\d+,?/m;
      if (line.test(before))
        return before.replace(line, (all, indent) => {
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

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** One Access, Schedule and Sounds file: what a scenario had of its own moves inside it. */
function mergeShared(io, scenarios) {
  for (const [key, fields] of Object.entries(SHARED)) {
    const paths = [...new Set(scenarios.flatMap((s) => s.config[key] ?? []))];
    const [first, ...others] = paths;
    if (others.length === 0) continue;
    const base = io.read(first);
    const own = {};
    for (const scenario of scenarios) {
      const path = scenario.config[key];
      if (path === undefined || path === first) continue;
      const doc = io.read(path);
      own[scenario.id] = Object.fromEntries(
        fields.filter((f) => !same(base[f], doc[f])).map((f) => [f, doc[f] ?? EMPTY[f]]),
      );
      scenario.config[key] = first;
    }
    io.write(first, { ...base, scenarios: { ...base.scenarios, ...own } });
    for (const path of others) io.remove(path);
  }
}

/** The social questions and the dialogue bank's prompts as one question bank. */
function mergeQuestions(io, world) {
  const library = world.library;
  if (!library || library.questionBank) return;
  const dialogue = io.read(library.dialogueBank);
  const social = library.socialQuestionBank ? io.read(library.socialQuestionBank) : undefined;
  const { prompts = [], ...rest } = dialogue;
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
      id: (social?.id ?? dialogue.id ?? "questions").replace(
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
function trimPeople(doc) {
  for (const p of doc.people ?? []) {
    delete p.socialCapital;
    delete p.person?.face;
  }
  for (const t of doc.personalities ?? []) delete t.socialCapital;
  for (const c of doc.characters ?? []) delete c.person?.face;
  return doc;
}

function upgradeWorld(dir, packageName) {
  const io = files(dir);
  const world = io.read(packageName);
  if (io.has(world.blueprint))
    io.write(world.blueprint, upgradeBlueprint(io.read(world.blueprint)));
  const scenarios = world.scenarios ? io.read(world.scenarios) : undefined;
  if (scenarios) mergeShared(io, scenarios.scenarios);
  mergeQuestions(io, world);
  const paths = new Set([
    world.characters,
    ...Object.entries(world.library ?? {}).flatMap(([k, v]) =>
      k === "puzzleBanks" ? v.map((p) => p.file) : v,
    ),
    ...(scenarios?.scenarios ?? []).flatMap((s) => Object.values(s.config)),
  ]);
  for (const path of paths)
    if (path !== undefined && io.has(path)) io.write(path, named(trimPeople(io.read(path))));
  if (scenarios) io.write(world.scenarios, named(scenarios));
  io.write(packageName, named(world));
}

for (const target of process.argv.slice(2)) {
  if (statSync(target).isFile()) {
    const io = files("");
    io.write(target, upgradeBlueprint(io.read(target)));
  } else {
    const name = readdirSync(target).find((n) => n.endsWith(".world"));
    if (name) upgradeWorld(target, name);
    else {
      console.error(`${target}: no .world file`);
      process.exitCode = 1;
      continue;
    }
  }
  console.log(`upgraded ${target}`);
}

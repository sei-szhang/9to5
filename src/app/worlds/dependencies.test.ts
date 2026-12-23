import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { dependenciesOf, FORMATS, PUZZLE_BANK, USES } from "./formats";

/** The element that owns the ids each id field of a Manifest schema holds. */
const OWNER: Readonly<Record<string, string>> = {
  taskId: "9to5-task-bank",
  taskIds: "9to5-task-bank",
  epicId: "9to5-task-bank",
  personId: "9to5-people-bank",
  dialogueId: "9to5-dialogue-bank",
  emailId: "9to5-schedule-bank",
  meetingId: "9to5-schedule-bank",
  spaceId: "9to5-blueprint",
  floorId: "9to5-blueprint",
  startRoom: "9to5-blueprint",
  gameType: PUZZLE_BANK,
  puzzleIds: PUZZLE_BANK,
  clipId: "9to5-audio-bank",
  clipIds: "9to5-audio-bank",
  voices: "9to5-audio-bank",
};

/** Every property name of a JSON schema. */
function propertiesIn(node: unknown, out = new Set<string>()): Set<string> {
  if (typeof node !== "object" || node === null) return out;
  for (const [key, value] of Object.entries(node)) {
    if (key === "properties") Object.keys(value as object).forEach((k) => out.add(k));
    propertiesIn(value, out);
  }
  return out;
}

/** The newest schema of a format, from `docs/schemas/<name>.v<n>.schema.json`. */
function schemaOf(format: string): unknown {
  const name = format.replace("9to5-", "");
  const pattern = new RegExp(`^${name}\\.v(\\d+)\\.schema\\.json$`);
  const newest = readdirSync("docs/schemas")
    .filter((f) => pattern.test(f))
    .sort((a, b) => Number(pattern.exec(a)?.[1]) - Number(pattern.exec(b)?.[1]))
    .pop();
  return newest === undefined
    ? undefined
    : JSON.parse(readFileSync(`docs/schemas/${newest}`, "utf8"));
}

describe("the Dependencies buttons of the editor", () => {
  const manifest = FORMATS.filter((f) => f.group === "manifest");

  it.each(manifest.map((f) => f.format))("lists every element whose ids %s holds", (format) => {
    const schema = schemaOf(format);
    // Without a schema the format would pass unchecked.
    expect(schema).toBeDefined();
    const named = [...propertiesIn(schema)].flatMap((key) => OWNER[key] ?? []);
    expect(dependenciesOf(format)).toEqual(expect.arrayContaining(named));
  });

  it("reads each list from the schema, and names only known formats", () => {
    const known = new Set(FORMATS.map((f) => f.format));
    for (const [format, uses = []] of Object.entries(USES)) {
      expect((schemaOf(format) as { "x-uses"?: unknown })["x-uses"], format).toEqual(uses);
      for (const used of uses) expect(known, `${format} uses ${used}`).toContain(used);
    }
    expect(Object.keys(USES).length).toBeGreaterThan(0);
  });

  it("opens trivia and minigames from every Manifest element that names tasks", () => {
    const withTasks = manifest.filter((f) => dependenciesOf(f.format).includes("9to5-task-bank"));
    expect(withTasks.map((f) => f.label).sort()).toEqual([
      "Access",
      "Colleagues",
      "Endings",
      "Scenarios",
      "Schedule",
    ]);
    for (const f of withTasks) {
      expect(dependenciesOf(f.format)).toContain("9to5-trivia-bank");
      expect(dependenciesOf(f.format)).toContain(PUZZLE_BANK);
    }
  });

  it("reaches every Library element that other elements can name", () => {
    const reached = new Set(FORMATS.flatMap((f) => dependenciesOf(f.format)));
    // Social only supplies the questions of the social test: nothing names it.
    const library = FORMATS.filter((f) => f.group === "library" && f.label !== "Social");
    for (const f of library) expect(reached, f.label).toContain(f.format);
  });
});

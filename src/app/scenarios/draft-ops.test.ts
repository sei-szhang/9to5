import { readdirSync, readFileSync, statSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStorage } from "../../platform/storage-memory";
import type { AppServices } from "../composition-root";
import { FakeDir } from "../../../test/helpers/fake-dir";
import { referenceCheck } from "./references";
import { refreshDraft, saveDraft, type DraftState } from "./draft-ops";
import { summarizeFolder } from "./bundled";
import { textsOfFolder } from "./store";
import { useUserFolder } from "./user-folder";
import { folderById } from "./useScenarios";

const brokenLinks = (...args: Parameters<typeof referenceCheck>): readonly string[] =>
  referenceCheck(...args).problems;

const SRC = "content/test/full-scenario-test";
const ID = "user/mine";

/** Every file of the preset as [path in folder, bytes]. */
function presetFiles(dir = "", out: [string, Uint8Array][] = []): [string, Uint8Array][] {
  for (const name of readdirSync(`${SRC}/${dir}`)) {
    const rel = `${dir}${name}`;
    if (statSync(`${SRC}/${rel}`).isDirectory()) presetFiles(`${rel}/`, out);
    else out.push([rel, new Uint8Array(readFileSync(`${SRC}/${rel}`))]);
  }
  return out;
}

const ask = (choice: "mine" | "disk" | "cancel") => {
  const seen: string[][] = [];
  return {
    seen,
    fn: (c: readonly string[]): Promise<"mine" | "disk" | "cancel"> => {
      seen.push([...c]);
      return Promise.resolve(choice);
    },
  };
};

let root: FakeDir;
let services: AppServices;

beforeEach(async () => {
  root = new FakeDir("user");
  for (const [rel, data] of presetFiles()) {
    root.put(`mine/${rel === "full-scenario-test.scnr" ? "mine.scnr" : rel}`, data);
  }
  services = { storage: new MemoryStorage() } as unknown as AppServices;
  await useUserFolder(root, false);
});

/** The editor's state right after opening the scenario. */
function opened(edits: Record<string, string> = {}): DraftState {
  const folder = folderById(ID);
  if (!folder) throw new Error("no folder");
  const baseline = textsOfFolder(folder);
  return {
    services,
    row: summarizeFolder(folder),
    folder,
    metaFile: "mine.scnr",
    texts: new Map([...baseline, ...Object.entries(edits)]),
    baseline,
    added: new Map(),
    savedAdded: new Set(),
  };
}

const diskText = async (path: string): Promise<string> => {
  let at: FakeDir = root;
  const parts = ["mine", ...path.split("/")];
  for (const part of parts.slice(0, -1)) {
    const next = at.children.get(part);
    if (!(next instanceof FakeDir)) return "";
    at = next;
  }
  const file = at.children.get(parts[parts.length - 1] ?? "");
  return file && "getFile" in file ? await (await file.getFile()).text() : "";
};

describe("access warnings (SCR-332)", () => {
  it("saves a scenario whose locks close off a coworker, and lists what is out of reach", async () => {
    const access = JSON.parse(opened().texts.get("cfg/access.json") ?? "") as { doors: object[] };
    access.doors.push({ connectionId: "f1-door-kitchen", state: "closed", access: "locked" });
    const out = await saveDraft(opened({ "cfg/access.json": JSON.stringify(access) }), [
      "cfg/access.json",
    ]);
    expect(out?.saved).toBe(true);
    expect(out?.saved ? out.warnings.join("\n") : "").toMatch(/sam-in-kitchen.*cannot be reached/);
    expect(await diskText("cfg/access.json")).toContain("f1-door-kitchen");
  });
});

describe("cross-reference check (SCR-103)", () => {
  it("finds no broken link in the Full Scenario Test", () => {
    const s = opened();
    expect(brokenLinks(s.texts, s.folder?.assets ?? new Map())).toEqual([]);
  });

  it("reports a furnishing id no bank holds", () => {
    const s = opened();
    const doc = JSON.parse(s.texts.get("cfg/furnishings.json") ?? "{}") as {
      placements: { furnishingId: string }[];
    };
    if (doc.placements[0]) doc.placements[0].furnishingId = "no-such-thing";
    const texts = new Map(s.texts).set("cfg/furnishings.json", JSON.stringify(doc));
    const problems = brokenLinks(texts, s.folder?.assets ?? new Map());
    expect(problems.some((p) => p.includes("no-such-thing"))).toBe(true);
  });

  it("reports a missing file the package names and a missing GLB", () => {
    const s = opened();
    const texts = new Map(s.texts);
    texts.delete("lib/people-bank.json");
    expect(brokenLinks(texts, s.folder?.assets ?? new Map()).join("\n")).toMatch(
      /lib\/people-bank\.json.*missing/,
    );
    expect(brokenLinks(s.texts, new Map()).join("\n")).toMatch(/\.glb" is missing/);
  });

  it("reports a room the blueprint lacks", () => {
    const s = opened();
    const doc = JSON.parse(s.texts.get("cfg/furnishings.json") ?? "{}") as {
      placements: { spaceId: string }[];
    };
    if (doc.placements[0]) doc.placements[0].spaceId = "no-such-room";
    const texts = new Map(s.texts).set("cfg/furnishings.json", JSON.stringify(doc));
    expect(brokenLinks(texts, s.folder?.assets ?? new Map()).join("\n")).toContain("no-such-room");
  });

  it("does not write a file when saving it would leave a broken link", async () => {
    const doc = JSON.parse(opened().texts.get("cfg/furnishings.json") ?? "{}") as {
      placements: { furnishingId: string }[];
    };
    if (doc.placements[0]) doc.placements[0].furnishingId = "no-such-thing";
    const edited = JSON.stringify(doc, null, 2);
    const before = await diskText("cfg/furnishings.json");
    const out = await saveDraft(opened({ "cfg/furnishings.json": edited }), [
      "cfg/furnishings.json",
    ]);
    expect(out?.saved).toBe(false);
    expect(out && !out.saved ? out.problems.length : 0).toBeGreaterThan(0);
    expect(await diskText("cfg/furnishings.json")).toBe(before);
  });

  it("saves an edit whose links hold, and stamps the package", async () => {
    const rules = JSON.parse(opened().texts.get("cfg/gameplay-rules.json") ?? "{}") as {
      reputation: { start: number };
    };
    rules.reputation.start = 55;
    const out = await saveDraft(
      opened({ "cfg/gameplay-rules.json": JSON.stringify(rules, null, 2) }),
      ["cfg/gameplay-rules.json"],
    );
    expect(out?.saved).toBe(true);
    expect(await diskText("cfg/gameplay-rules.json")).toContain("55");
    expect(await diskText("mine.scnr")).toContain("modified");
  });

  it("saves a valid GLB added in the editor", async () => {
    const s = opened();
    const glb = [...(s.folder?.assets ?? [])][0];
    expect(glb).toBeDefined();
    const added = new Map([["lib/assets/extra.glb", glb?.[1] ?? new Uint8Array()]]);
    const out = await saveDraft({ ...s, added }, ["lib/assets/extra.glb"]);
    expect(out?.saved).toBe(true);
    expect(root.children.get("mine")).toBeInstanceOf(FakeDir);
    expect(await diskText("lib/assets/extra.glb")).not.toBe("");
  });
});

describe("Refresh (SCR-101)", () => {
  it("loads a file changed outside the editor when the editor has no edits", async () => {
    const state = opened();
    root.put("mine/cfg/gameplay-rules.json", '{"format":"x","version":1,"outside":true}');
    await useUserFolder(root, false);
    const a = ask("cancel");
    const out = await refreshDraft(state, a.fn);
    expect(a.seen).toEqual([]);
    expect(out.merged && out.next.texts.get("cfg/gameplay-rules.json")).toContain("outside");
  });

  it("asks when a file was edited in the editor and outside, and honors each answer", async () => {
    const state = opened({ "cfg/gameplay-rules.json": '{"mine":true}' });
    root.put("mine/cfg/gameplay-rules.json", '{"disk":true}');
    const cancel = ask("cancel");
    const cancelled = await refreshDraft(state, cancel.fn);
    expect(cancel.seen).toEqual([["cfg/gameplay-rules.json"]]);
    expect(cancelled.merged).toBe(false);
    const keep = await refreshDraft(state, ask("mine").fn);
    expect(keep.merged && keep.next.texts.get("cfg/gameplay-rules.json")).toBe('{"mine":true}');
    const take = await refreshDraft(state, ask("disk").fn);
    const diskCopy = take.merged ? take.next.texts.get("cfg/gameplay-rules.json") : "";
    expect(diskCopy).toContain("disk");
    expect(take.merged && take.next.baseline.get("cfg/gameplay-rules.json")).toContain("disk");
  });

  it("keeps a file deleted on disk in the editor, and Save writes it again", async () => {
    const state = opened();
    const cfg = root.children.get("mine");
    if (!(cfg instanceof FakeDir)) throw new Error("no folder");
    const dir = cfg.children.get("cfg");
    if (!(dir instanceof FakeDir)) throw new Error("no cfg");
    dir.children.delete("gameplay-rules.json");
    const out = await refreshDraft(state, ask("disk").fn);
    expect(out.merged).toBe(true);
    if (!out.merged) return;
    expect(out.note).toContain("gameplay-rules.json");
    expect(out.next.texts.has("cfg/gameplay-rules.json")).toBe(true);
    expect(out.next.baseline.has("cfg/gameplay-rules.json")).toBe(false);
    expect(await diskText("cfg/gameplay-rules.json")).toBe("");
    const after = { ...state, texts: out.next.texts, baseline: out.next.baseline };
    const saved = await saveDraft(after, ["cfg/gameplay-rules.json"]);
    expect(saved?.saved).toBe(true);
    expect(await diskText("cfg/gameplay-rules.json")).toContain("9to5-gameplay-rules");
  });
});

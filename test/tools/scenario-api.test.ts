import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  deleteFolder,
  listFolders,
  originAllowed,
  writeFolder,
} from "../../tools/scenario-api.mjs";

function userDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "9to5-user-"));
  mkdirSync(join(dir, "mine", "furnishing-assets"), { recursive: true });
  writeFileSync(join(dir, "mine", "scenario.json"), '{"a":1}');
  writeFileSync(join(dir, "mine", "broken.json"), "{nope");
  writeFileSync(join(dir, "mine", "furnishing-assets", "x.glb"), Buffer.from([1, 2, 3]));
  writeFileSync(join(dir, "README.md"), "hi");
  return dir;
}

describe("local scenario API (SCR-042)", () => {
  it("lists user folders with their JSON and GLB files and skips bad JSON", async () => {
    const folders = await listFolders(userDir());
    expect(folders).toEqual([
      {
        id: "user/mine",
        files: { "scenario.json": { a: 1 } },
        assets: { "furnishing-assets/x.glb": "AQID" },
      },
    ]);
    expect(await listFolders(join(tmpdir(), "does-not-exist-9to5"))).toEqual([]);
  });

  it("deletes a scenario folder by plain name only", async () => {
    const dir = userDir();
    expect(await deleteFolder("../etc", dir)).toBe(false);
    expect(await deleteFolder("mine", dir)).toBe(true);
    expect(existsSync(join(dir, "mine"))).toBe(false);
  });

  it("deletes the folder with every file and sub-folder in it", async () => {
    const dir = userDir();
    await deleteFolder("mine", dir);
    expect(existsSync(join(dir, "mine", "furnishing-assets", "x.glb"))).toBe(false);
    expect(existsSync(join(dir, "mine", "broken.json"))).toBe(false);
    expect(existsSync(join(dir, "README.md"))).toBe(true);
  });

  it("writes JSON files and GLB assets into a folder, and refuses other names", async () => {
    const dir = userDir();
    const ok = await writeFolder(
      "new-one",
      { files: { "scenario.json": '{"b":2}' }, assets: { "furnishing-assets/y.glb": "AQID" } },
      dir,
    );
    expect(ok).toBe(true);
    expect(readFileSync(join(dir, "new-one", "scenario.json"), "utf8")).toBe('{"b":2}');
    expect([...readFileSync(join(dir, "new-one", "furnishing-assets", "y.glb"))]).toEqual([
      1, 2, 3,
    ]);
    expect(await writeFolder("../x", { files: {} }, dir)).toBe(false);
    expect(await writeFolder("mine", { files: { "../evil.json": "{}" } }, dir)).toBe(false);
    expect(await writeFolder("mine", { files: { "run.sh": "x" } }, dir)).toBe(false);
    expect(await writeFolder("mine", { assets: { "other/x.glb": "AQID" } }, dir)).toBe(false);
    expect(existsSync(join(dir, "evil.json"))).toBe(false);
  });

  it("answers only the file page and localhost", () => {
    expect(originAllowed(undefined)).toBe(true);
    expect(originAllowed("null")).toBe(true);
    expect(originAllowed("http://localhost:5173")).toBe(true);
    expect(originAllowed("https://example.com")).toBe(false);
  });
});

import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { deleteFolder, listFolders, originAllowed } from "../../tools/scenario-api.mjs";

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

  it("answers only the file page and localhost", () => {
    expect(originAllowed(undefined)).toBe(true);
    expect(originAllowed("null")).toBe(true);
    expect(originAllowed("http://localhost:5173")).toBe(true);
    expect(originAllowed("https://example.com")).toBe(false);
  });
});

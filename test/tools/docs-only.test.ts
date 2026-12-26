import { readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { describe, expect, it } from "vitest";
import { isDocsOnly } from "../../tools/docs-only.mjs";

/** Every file under docs/ that a source module imports, as a repository path or glob. */
function importedDocs(): string[] {
  const found: string[] = [];
  for (const file of readdirSync("src", { recursive: true, encoding: "utf8" })) {
    if (!/\.tsx?$/.test(file) || file.includes(".test.")) continue;
    const from = posix.dirname(posix.join("src", file.replaceAll("\\", "/")));
    const text = readFileSync(join("src", file), "utf8");
    for (const [, path] of text.matchAll(/["']((?:\.\.\/)+docs\/[^"'?]+)/g))
      found.push(posix.join(from, path ?? ""));
  }
  return found;
}

describe("docs-only changes (CI skips the browser smoke tests)", () => {
  it("counts documents and root Markdown files", () => {
    expect(isDocsOnly(["docs/README.md", "docs/history/entries/D-1-a.md", "README.md"])).toBe(true);
  });

  it("does not count code, content, the workflow or an empty change", () => {
    for (const path of ["src/main.tsx", "content/a.md", ".github/workflows/ci.yml"])
      expect(isDocsOnly(["docs/README.md", path]), path).toBe(false);
    expect(isDocsOnly([])).toBe(false);
  });

  it("does not count any file under docs/ that is built into the game", () => {
    const imported = importedDocs();
    expect(imported.length).toBeGreaterThan(5);
    // A glob stands for the files it matches: try one of each kind.
    const paths = imported.flatMap((p) =>
      p.includes("*") ? [p.replace(/\{[^}]*\}|\*\.?/g, "x")] : [p],
    );
    for (const path of paths) expect(isDocsOnly([path]), path).toBe(false);
  });
});

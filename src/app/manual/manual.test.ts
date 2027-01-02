import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HELP_PAGES } from "../../game/help-pages";
import { CHAPTERS, chaptersFor } from "./chapters";
import { directiveName } from "./directive";

const source = readFileSync("docs/manual/user-manual.md", "utf8");
/** The diagrams are shared with the page for world makers, which the app does not show. */
const making = readFileSync("docs/manual/world-making.md", "utf8");

describe("the user manual", () => {
  it("has chapters with unique addresses", () => {
    expect(CHAPTERS.length).toBeGreaterThan(10);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  });

  it("includes the Help! pages and the controls", () => {
    const names = source
      .split(/\r?\n/)
      .flatMap((line) => directiveName(line) ?? [])
      .sort();
    // The chapters on the screen, the controls and talking say in full what those pages say.
    const own = ["screen", "talk", "controls"];
    const pages = HELP_PAGES.filter((p) => !own.includes(p.id));
    const want = [...pages.map((p) => `help:${p.id}`), "controls"].sort();
    expect(names).toEqual(want);
  });

  it("shows every diagram, and names none that is missing", () => {
    const used = [
      ...`${source}\n${making}`.matchAll(/^!\[[^\]]+\]\(diagrams\/([\w-]+)\.svg\)$/gm),
    ].map((m) => m[1] ?? "");
    for (const name of used)
      expect(existsSync(`docs/manual/diagrams/${name}.svg`), name).toBe(true);
    const drawn = readdirSync("docs/manual/diagrams").filter((f) => f.endsWith(".mmd"));
    expect([...used].sort()).toEqual(drawn.map((f) => f.replace(".mmd", "")).sort());
  });

  it("shows every screenshot, and names none that is missing", () => {
    const used = [...source.matchAll(/^!\[[^\]]+\]\(screenshots\/([\w-]+\.webp)\)$/gm)].map(
      (m) => m[1] ?? "",
    );
    expect([...used].sort()).toEqual(
      readdirSync("docs/manual/screenshots")
        .filter((f) => f.endsWith(".webp"))
        .sort(),
    );
  });

  it("finds shared text by search", () => {
    const found = chaptersFor("touch").filter((c) => c.search.includes("joystick"));
    expect(found.map((c) => c.id)).toContain("moving-and-looking");
  });
});

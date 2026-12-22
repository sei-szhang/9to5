import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HELP_PAGES } from "../../game/help-pages";
import { CHAPTERS } from "./chapters";

const source = readFileSync("docs/manual/user-manual.md", "utf8");

describe("the user manual", () => {
  it("has chapters with unique addresses", () => {
    expect(CHAPTERS.length).toBeGreaterThan(10);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  });

  it("includes every Help! page, the controls and the scenario map", () => {
    const names = [...source.matchAll(/^<!-- (\S+) -->/gm)].map((m) => m[1]).sort();
    // The chapters on the screen and on coworkers say in full what those two pages say in short.
    const pages = HELP_PAGES.filter((p) => p.id !== "screen" && p.id !== "talk");
    const want = [...pages.map((p) => `help:${p.id}`), "controls", "scenario-map"].sort();
    expect(names).toEqual(want);
  });

  it("shows every diagram, and names none that is missing", () => {
    const used = [...source.matchAll(/^!\[[^\]]+\]\(diagrams\/([\w-]+)\.svg\)$/gm)].map(
      (m) => m[1] ?? "",
    );
    for (const name of used)
      expect(existsSync(`docs/manual/diagrams/${name}.svg`), name).toBe(true);
    const drawn = readdirSync("docs/manual/diagrams").filter((f) => f.endsWith(".mmd"));
    expect([...used].sort()).toEqual(drawn.map((f) => f.replace(".mmd", "")).sort());
  });

  it("shows every screenshot, and names none that is missing", () => {
    const used = [...source.matchAll(/^!\[[^\]]+\]\(screenshots\/([\w-]+\.webp)\)$/gm)].map(
      (m) => m[1] ?? "",
    );
    expect([...used].sort()).toEqual(readdirSync("docs/manual/screenshots").sort());
  });

  it("finds shared text by search", () => {
    const found = CHAPTERS.filter((c) => c.search.includes("joystick"));
    expect(found.map((c) => c.id)).toContain("moving-and-looking");
  });
});

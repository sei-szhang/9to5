import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMATS, USES } from "./formats";

const doc = readFileSync("docs/scenario-map.md", "utf8");

describe("the scenario map page (SCR-100)", () => {
  it("names each file of the Full Scenario Test once", () => {
    for (const name of [
      "/blueprint.json",
      "/variants.json",
      "/setup.json",
      "/furnishings.json",
      "/player-schedule-setup.json",
      "/gameplay-rules.json",
      "/building-finishes.json",
      "/furnishing-bank.json",
      "/decoration-bank.json",
      "/people-bank.json",
      "/dialogue-bank.json",
      "/task-bank.json",
      "/schedule-bank.json",
      "/trivia-bank.json",
      "/access.json",
      "/social-question-bank.json",
      "/sudoku-puzzles-bank.json",
      ".scnr",
    ]) {
      expect(doc.split(name).length - 1, `${name} is named once`).toBe(1);
    }
  });

  it("draws the same links between Manifest and Library tabs as the Go to buttons", () => {
    const diagram = /```mermaid\n([\s\S]*?)```/.exec(doc)?.[1] ?? "";
    const nodes = new Map<string, string>();
    for (const [, id, label, manifest] of diagram.matchAll(
      /^ {2}(\w+)\[(\w+)\](:::manifest)?$/gm,
    )) {
      const group = manifest ? "manifest" : "library";
      const format = FORMATS.find((f) => f.group === group && f.label === label)?.format;
      if (id !== undefined && format !== undefined) nodes.set(id, format);
    }
    const drawn = [...diagram.matchAll(/(\w+) -(?:\.-)?-?> (\w+)/g)].map(
      ([, a, b]) => `${nodes.get(a ?? "") ?? a} -> ${nodes.get(b ?? "") ?? b}`,
    );
    const shown = new Set(nodes.values());
    const want = [...shown].flatMap((f) =>
      (USES[f] ?? []).filter((d) => shown.has(d)).map((d) => `${f} -> ${d}`),
    );
    expect(drawn.sort()).toEqual(want.sort());
  });

  it("gives every tab a unique name", () => {
    const labels = FORMATS.map((f) => `${f.group}/${f.label}`);
    expect(new Set(labels).size).toBe(labels.length);
    const banks = FORMATS.filter((f) => f.group === "library").map((f) => f.label);
    for (const label of ["Assets", "Events"]) expect(banks).toContain(label);
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMATS, infoOf } from "./formats";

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

  it("draws every dependency between Library tabs, by tab name", () => {
    const diagram = /```mermaid\n([\s\S]*?)```/.exec(doc)?.[1] ?? "";
    const id = (format: string): string | undefined =>
      new RegExp(`(\\w+)\\[${infoOf(format)?.label ?? ""}\\]`).exec(
        diagram.slice(diagram.indexOf("subgraph library")),
      )?.[1];
    for (const f of FORMATS.filter((x) => x.group === "library" && x.depends.length > 0)) {
      for (const dep of f.depends) {
        expect(diagram, `${f.format} -> ${dep}`).toContain(`${id(f.format)} --> ${id(dep)}\n`);
      }
    }
  });

  it("gives every tab a unique name", () => {
    const labels = FORMATS.map((f) => `${f.group}/${f.label}`);
    expect(new Set(labels).size).toBe(labels.length);
    const banks = FORMATS.filter((f) => f.group === "library").map((f) => f.label);
    for (const label of ["Assets", "Events"]) expect(banks).toContain(label);
  });
});

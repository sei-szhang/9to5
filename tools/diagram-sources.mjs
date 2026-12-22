/** Which Mermaid sources become which SVG files (shared by tools/diagrams.mjs and its test). */
import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";

const help = ["flow", "controls", "tasks", "points", "calendar", "access"];

const manual = readdirSync(new URL("../docs/manual/diagrams/", import.meta.url))
  .filter((f) => f.endsWith(".mmd"))
  .sort();

export const DIAGRAMS = [
  ...help.map((n) => ({ src: `src/game/diagrams/${n}.mmd`, out: `src/game/diagrams/${n}.svg` })),
  ...manual.map((f) => ({
    src: `docs/manual/diagrams/${f}`,
    out: `docs/manual/diagrams/${f.replace(/mmd$/, "svg")}`,
  })),
  // The mermaid block of the scenario map page, which GitHub renders from the Markdown itself.
  { src: "docs/scenario-map.md", out: "src/app/scenarios/diagrams/scenario-map.svg" },
];

/** The diagram text: a `.mmd` file, or the first mermaid block of a Markdown file. */
export function diagramSource(diagram, read) {
  const text = read(diagram.src).replace(/\r\n/g, "\n");
  if (!diagram.src.endsWith(".md")) return text;
  const block = /```mermaid\n([\s\S]*?)```/.exec(text);
  if (!block) throw new Error(`${diagram.src} has no mermaid block`);
  return block[1];
}

export function sourceHash(source) {
  return createHash("sha256").update(source).digest("hex").slice(0, 16);
}

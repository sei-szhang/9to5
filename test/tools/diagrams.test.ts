import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DIAGRAMS, diagramSource, sourceHash } from "../../tools/diagram-sources.mjs";

describe("rendered diagrams", () => {
  it.each(DIAGRAMS)("$out matches its source (else run `npm run diagrams`)", (diagram) => {
    const source = diagramSource(diagram, (p) => readFileSync(p, "utf8"));
    expect(readFileSync(diagram.out, "utf8")).toContain(`<!-- source ${sourceHash(source)} -->`);
  });
});

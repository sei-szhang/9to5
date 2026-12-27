import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), "utf8");

describe("logo", () => {
  it.each(["full-world-test", "tutorial-object-games"])("%s shows the source file", (world) => {
    const copy = read(`../../../content/tutorial/${world}/lib/images/company-logo.svg`);
    expect(copy, "run `npm run icons`").toBe(read("./logo.svg"));
  });
});

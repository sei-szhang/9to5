/** Every Markdown file with sections starts them with an up to date table of contents. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { markdownFiles, withContents } from "../../tools/toc.mjs";

describe("tables of contents", () => {
  it("are up to date (else run `node tools/toc.mjs`)", () => {
    const stale = markdownFiles().filter((file) => {
      const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
      return withContents(text) !== text;
    });
    expect(stale).toEqual([]);
  });

  it("go above the first section and list each one", () => {
    const page = "# T\n\nIntro.\n\n## One\n\n```md\n## not one\n```\n\n## Two\n";
    const done = withContents(page);
    expect(done).toContain("Intro.\n\n**Contents:** [One](#one) · [Two](#two)\n\n## One");
    expect(withContents(done)).toBe(done);
  });

  it("leave a page with one section alone", () => {
    expect(withContents("# T\n\n## Only\n")).toBe("# T\n\n## Only\n");
  });
});

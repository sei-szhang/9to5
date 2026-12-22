import { describe, expect, it } from "vitest";
import { imageFileProblem, sizedSvg, svgProblem } from "./images";

const svg = (body: string, root = 'viewBox="0 0 20 10"') => `<svg ${root}>${body}</svg>`;

describe("pictures from scenario files (SCR-550)", () => {
  it("accepts a plain drawing", () => {
    expect(svgProblem(svg('<rect fill="url(#g)"/><use href="#a"/><text>on the wall</text>'))).toBe(
      undefined,
    );
  });

  it.each([
    "<script>alert(1)</script>",
    "<svg:script/>",
    '<rect onload="x()"/>',
    '<a href="javascript:x()"/>',
    '<image href="https://example.com/a.png"/>',
    "<image xlink:href='other.svg'/>",
    "<style>@import 'x.css';</style>",
    '<rect style="fill:url(https://example.com/x)"/>',
    "<foreignObject/>",
  ])("refuses %s", (body) => {
    expect(svgProblem(svg(body))).toBeDefined();
  });

  it("needs a size", () => {
    expect(svgProblem(svg("", ""))).toContain("viewBox");
    expect(svgProblem("<p>no</p>")).toBeDefined();
  });

  it("gives an SVG a namespace and a pixel size", () => {
    const out = sizedSvg(svg("", 'viewBox="0 0 20 10" width="100%"'));
    expect(out).toContain('width="1024" height="512"');
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(out).not.toContain("100%");
  });

  it("checks that a file is what its name says", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0]);
    expect(imageFileProblem("a.png", png)).toBeUndefined();
    expect(imageFileProblem("a.jpg", png)).toBeDefined();
    expect(imageFileProblem("a.png", new Uint8Array(3_000_000))).toContain("2 MB");
  });
});

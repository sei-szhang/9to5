/**
 * Renders the Mermaid diagrams to SVG files that are committed and built into 9to5.html, so the
 * game ships no Mermaid library and `npm run build` needs no browser. Run `npm run diagrams` after
 * changing a source; `test/tools/diagrams.test.ts` fails while an SVG is out of date.
 *
 * Uses Playwright's Chromium, or the browser at CHROME_PATH.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright-core";
import { DIAGRAMS, diagramSource, sourceHash } from "./diagram-sources.mjs";

const CONFIG = {
  startOnLoad: false,
  securityLevel: "strict",
  deterministicIds: true,
  theme: "base",
  themeVariables: {
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: "14px",
    primaryColor: "#e8eef7",
    primaryBorderColor: "#4a5d7a",
    primaryTextColor: "#1b2433",
    lineColor: "#4a5d7a",
    clusterBkg: "#f7f9fc",
    clusterBorder: "#b7c3d6",
    titleColor: "#1b2433",
  },
  htmlLabels: false,
  flowchart: { htmlLabels: false, nodeSpacing: 24, rankSpacing: 46, padding: 10 },
};

const mermaidPath = createRequire(import.meta.url).resolve("mermaid/dist/mermaid.min.js");
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
);
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><body></body>");
  await page.addScriptTag({ path: mermaidPath });
  for (const diagram of DIAGRAMS) {
    const source = diagramSource(diagram, (p) => readFileSync(p, "utf8"));
    const svg = await page.evaluate(
      async ({ config, text }) => {
        const mermaid = globalThis.mermaid;
        mermaid.initialize(config);
        const { svg } = await mermaid.render("d", text);
        const host = globalThis.document.createElement("div");
        host.innerHTML = svg;
        const el = host.querySelector("svg");
        // An <img> needs a size of its own; Mermaid only sets width="100%".
        const [, , w, h] = el.getAttribute("viewBox").split(/\s+/).map(Number);
        el.setAttribute("width", String(Math.ceil(w)));
        el.setAttribute("height", String(Math.ceil(h)));
        el.style.background = "#ffffff";
        return new globalThis.XMLSerializer().serializeToString(el);
      },
      { config: CONFIG, text: source },
    );
    writeFileSync(diagram.out, `${svg}\n<!-- source ${sourceHash(source)} -->\n`);
    console.log(`Wrote ${diagram.out}`);
  }
} finally {
  await browser.close();
}

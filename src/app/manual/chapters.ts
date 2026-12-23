import scenarioMap from "../../../docs/spec/scenario-map.md?raw";
import manual from "../../../docs/manual/user-manual.md?raw";
import { CONTROLS, HELP_PAGES } from "../../game";

/** One `##` chapter of the user manual. */
export interface Chapter {
  /** Part of the chapter's address, `#/manual/<id>`. */
  readonly id: string;
  readonly title: string;
  /** The chapter's Markdown, without its heading. */
  readonly text: string;
  /** Everything a reader sees in the chapter, lower-case, for the search box. */
  readonly search: string;
}

const slug = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The shared text a directive comment pulls in, for searching. */
function sharedText(name: string): string {
  if (name === "controls") return CONTROLS.flat().join(" ");
  if (name === "scenario-map") return scenarioMap;
  const page = HELP_PAGES.find((p) => `help:${p.id}` === name);
  return page ? [page.title, page.lead, ...page.points].join(" ") : "";
}

/** Splits the manual at its `##` headings; the text above the first one is for GitHub readers. */
export function parseChapters(source: string): readonly Chapter[] {
  return source
    .split(/^## /m)
    .slice(1)
    .map((part) => {
      const [head = "", ...rest] = part.split(/\r?\n/);
      const title = head.trim();
      const text = rest.join("\n");
      const shared = [...text.matchAll(/^<!-- (\S+) -->/gm)].map((m) => sharedText(m[1] ?? ""));
      const search = [title, text, ...shared].join(" ").replace(/[*`|]/g, "").toLowerCase();
      return { id: slug(title), title, text, search };
    });
}

/** The chapters of the bundled manual, in order. */
export const CHAPTERS = parseChapters(manual);

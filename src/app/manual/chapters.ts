import { fillStation, GENERAL_WORDS } from "../../workweek";
import { directiveName } from "./directive";
import manual from "../../../docs/manual/user-manual.md?raw";
import {
  CONTROLS,
  controlsKind,
  forDevice,
  helpPages,
  pointLines,
  type ControlsKind,
} from "../../game";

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
function sharedText(name: string, kind: ControlsKind): string {
  if (name === "controls") return fillStation(CONTROLS[kind].flat().join(" "), GENERAL_WORDS);
  const page = helpPages(kind).find((p) => `help:${p.id}` === name);
  return page
    ? fillStation(
        [page.title, page.lead, ...page.points.flatMap(pointLines)].join(" "),
        GENERAL_WORDS,
      )
    : "";
}

/**
 * Splits the manual at its `##` headings, as a PC or a phone reads it; the text above the first one
 * is for GitHub readers.
 */
export function parseChapters(source: string, kind: ControlsKind = "mouse"): readonly Chapter[] {
  return source
    .split(/^## /m)
    .slice(1)
    .map((part) => {
      const [head = "", ...rest] = part.split(/\r?\n/);
      const title = head.trim();
      const text = rest.join("\n");
      const shared = rest.flatMap((line) => {
        const name = directiveName(line);
        return name === undefined ? [] : [sharedText(name, kind)];
      });
      const search = [title, text, ...shared].join(" ").replace(/[*`|]/g, "").toLowerCase();
      return { id: slug(title), title, text, search };
    });
}

/** The chapters of the bundled manual, in order. */
export const chaptersFor = (kind: ControlsKind): readonly Chapter[] =>
  parseChapters(forDevice(manual, kind), kind);

/** The chapters as this device reads them. */
export const CHAPTERS = chaptersFor(controlsKind());

import type { JSX } from "preact";
import scenarioMap from "../../../docs/scenario-map.md?raw";
import diagram from "./diagrams/scenario-map.svg";

/** Bold and `code` spans of one line. */
function inline(text: string): (string | JSX.Element)[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length > 1)
      return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 3)
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

const cells = (line: string): string[] =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => c.trim());

/** One block read from the lines: the element and the index of the next line. */
type Block = readonly [JSX.Element, number];

/** The page's one mermaid block, shown as the SVG rendered from it (`npm run diagrams`). */
function diagramBlock(lines: readonly string[], at: number, key: number): Block {
  let i = at + 1;
  while (i < lines.length && !(lines[i] ?? "").startsWith("```")) i += 1;
  return [
    <div key={key} class="scn-map__scroll">
      <img
        class="scn-map__diagram"
        src={diagram}
        alt="Which Blueprint, Manifest and Library tabs use names from which others"
      />
    </div>,
    i + 1,
  ];
}

function tableBlock(lines: readonly string[], at: number, key: number): Block {
  const rows: string[][] = [];
  let i = at;
  while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
    if (!/^\|[\s|:-]+\|$/.test(lines[i] ?? "")) rows.push(cells(lines[i] ?? ""));
    i += 1;
  }
  const [head, ...body] = rows;
  return [
    <table key={key} class="scn-table">
      <thead>
        <tr>
          {head?.map((c, n) => (
            <th key={n}>{inline(c)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {body.map((r, n) => (
          <tr key={n}>
            {r.map((c, m) => (
              <td key={m}>{inline(c)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>,
    i,
  ];
}

function listBlock(lines: readonly string[], at: number, key: number): Block {
  const items: string[] = [];
  let i = at;
  while (i < lines.length && (lines[i] ?? "").startsWith("- "))
    items.push((lines[i++] ?? "").slice(2));
  return [
    <ul key={key}>
      {items.map((t, n) => (
        <li key={n}>{inline(t)}</li>
      ))}
    </ul>,
    i,
  ];
}

function paragraphBlock(lines: readonly string[], at: number, key: number): Block {
  const para: string[] = [];
  let i = at;
  while (
    i < lines.length &&
    (lines[i] ?? "").trim() !== "" &&
    !/^(```|#|\||- )/.test(lines[i] ?? "")
  )
    para.push(lines[i++] ?? "");
  return [<p key={key}>{inline(para.join(" "))}</p>, i];
}

function headingBlock(line: string, at: number, key: number): Block {
  const level = line.indexOf(" ");
  const Tag = `h${String(level + 1)}` as "h2" | "h3" | "h4";
  return [<Tag key={key}>{inline(line.slice(level + 1))}</Tag>, at + 1];
}

/** The block that starts at line `at`, or undefined for a blank line. */
function blockAt(lines: readonly string[], at: number, key: number): Block | undefined {
  const line = lines[at] ?? "";
  if (line.startsWith("```mermaid")) return diagramBlock(lines, at, key);
  if (/^#{1,3} /.test(line)) return headingBlock(line, at, key);
  if (line.startsWith("|")) return tableBlock(lines, at, key);
  if (line.startsWith("- ")) return listBlock(lines, at, key);
  return line.trim() === "" ? undefined : paragraphBlock(lines, at, key);
}

/**
 * A small Markdown reader for the scenario map: headings, paragraphs, bullet lists, tables and
 * the mermaid diagram. It reads only what that page uses.
 */
export function Markdown({ text }: { readonly text: string }): JSX.Element {
  // A checkout on Windows has CRLF line ends.
  const lines = text.split(/\r?\n/);
  const out: JSX.Element[] = [];
  let i = 0;
  while (i < lines.length) {
    const block = blockAt(lines, i, out.length);
    if (block) {
      out.push(block[0]);
      i = block[1];
    } else i += 1;
  }
  return <div class="scn-map">{out}</div>;
}

/** The scenario map page (docs/scenario-map.md), for the Help button of the Scenario Editor. */
export function MapHelp(): JSX.Element {
  // The popup has the page's title already, so the first heading is left out.
  return <Markdown text={scenarioMap.replace(/^# .*\r?\n/, "")} />;
}

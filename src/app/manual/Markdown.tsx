import type { ComponentChildren, JSX } from "preact";
import { directiveName } from "./directive";

/** How a page's special parts are drawn. */
export interface MarkdownExtras {
  /** The image of `![alt](src)` alone on a line. */
  readonly image?: (src: string, alt: string) => ComponentChildren;
  /** A ` ```mermaid ` block. */
  readonly mermaid?: () => ComponentChildren;
  /** A comment alone on a line, `<!-- name -->`, which GitHub hides. */
  readonly directive?: (name: string) => ComponentChildren;
}

/** Bold, `code` spans and web links of one line. */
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

/** One block read from the lines: what to show and the index of the next line. */
type Block = readonly [ComponentChildren, number];

const IMAGE = /^!\[([^\]]*)\]\(([^)]+)\)$/;
const LIST = /^(- |\d+\. )/;
const SPECIAL = /^(```|#|\||- |\d+\. |!\[|<!--)/;

function tableBlock(lines: readonly string[], at: number, key: number): Block {
  const rows: string[][] = [];
  let i = at;
  while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
    if (!/^\|[\s|:-]+\|$/.test(lines[i] ?? "")) rows.push(cells(lines[i] ?? ""));
    i += 1;
  }
  const [head, ...body] = rows;
  return [
    <div key={key} class="md-table">
      <table class="scn-table">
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
      </table>
    </div>,
    i,
  ];
}

/** A bullet or numbered list; indented lines continue the item above. */
function listBlock(lines: readonly string[], at: number, key: number): Block {
  const ordered = !(lines[at] ?? "").startsWith("- ");
  const items: string[] = [];
  let i = at;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (LIST.test(line)) items.push(line.replace(LIST, ""));
    else if (/^ {2,}\S/.test(line) && items.length > 0)
      items.push(`${items.pop() ?? ""} ${line.trim()}`);
    else break;
    i += 1;
  }
  const Tag = ordered ? "ol" : "ul";
  return [
    <Tag key={key}>
      {items.map((t, n) => (
        <li key={n}>{inline(t)}</li>
      ))}
    </Tag>,
    i,
  ];
}

function paragraphBlock(lines: readonly string[], at: number, key: number): Block {
  const para: string[] = [];
  let i = at;
  while (i < lines.length && (lines[i] ?? "").trim() !== "" && !SPECIAL.test(lines[i] ?? ""))
    para.push(lines[i++] ?? "");
  // A line that only looks special is kept as text, so the reader always moves on.
  if (para.length === 0) para.push(lines[i++] ?? "");
  return [<p key={key}>{inline(para.join(" "))}</p>, i];
}

function headingBlock(line: string, at: number, key: number): Block {
  const level = line.indexOf(" ");
  const Tag = `h${String(Math.min(level + 1, 5))}` as "h2" | "h3" | "h4" | "h5";
  const text = line.slice(level + 1);
  // A heading that names a world section can take that section's color.
  const section = /^(Blueprint|Manifest|Library)\b/.exec(text)?.[1]?.toLowerCase();
  return [
    <Tag key={key} data-section={section}>
      {inline(text)}
    </Tag>,
    at + 1,
  ];
}

/** A block the page's owner draws: a mermaid block, an image or a directive. */
function extraBlock(
  lines: readonly string[],
  at: number,
  key: number,
  extras: MarkdownExtras,
): Block | undefined {
  const line = lines[at] ?? "";
  if (line.startsWith("```mermaid")) {
    let i = at + 1;
    while (i < lines.length && !(lines[i] ?? "").startsWith("```")) i += 1;
    return [<div key={key}>{extras.mermaid?.()}</div>, i + 1];
  }
  const image = IMAGE.exec(line);
  if (image) return [<div key={key}>{extras.image?.(image[2] ?? "", image[1] ?? "")}</div>, at + 1];
  const directive = directiveName(line);
  if (directive !== undefined)
    return [<div key={key}>{extras.directive?.(directive)}</div>, at + 1];
  return undefined;
}

/** The block that starts at line `at`, or undefined for a blank line. */
function blockAt(
  lines: readonly string[],
  at: number,
  key: number,
  extras: MarkdownExtras,
): Block | undefined {
  const line = lines[at] ?? "";
  if (line.trim() === "") return undefined;
  const extra = extraBlock(lines, at, key, extras);
  if (extra) return extra;
  if (/^#{1,4} /.test(line)) return headingBlock(line, at, key);
  if (line.startsWith("|")) return tableBlock(lines, at, key);
  if (LIST.test(line)) return listBlock(lines, at, key);
  return paragraphBlock(lines, at, key);
}

/**
 * A small Markdown reader for the pages the game shows: headings, paragraphs, lists, tables,
 * images, mermaid blocks and directive comments. It reads only what those pages use.
 */
export function Markdown(
  props: { readonly text: string; readonly class?: string } & MarkdownExtras,
): JSX.Element {
  // A checkout on Windows has CRLF line ends.
  const lines = props.text.split(/\r?\n/);
  const out: ComponentChildren[] = [];
  let i = 0;
  while (i < lines.length) {
    const block = blockAt(lines, i, out.length, props);
    if (block) {
      out.push(block[0]);
      i = block[1];
    } else i += 1;
  }
  return <div class={props.class}>{out}</div>;
}

import type { JSX, RefObject } from "preact";
import { useState } from "preact/hooks";

/** Line (1-based), column and total line count at a caret offset. */
export function caretInfo(
  text: string,
  offset: number,
): { line: number; col: number; lines: number } {
  const before = text.slice(0, offset);
  const lastBreak = before.lastIndexOf("\n");
  let line = 1;
  for (let i = before.indexOf("\n"); i !== -1; i = before.indexOf("\n", i + 1)) line += 1;
  let lines = 1;
  for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1)) lines += 1;
  return { line, col: offset - lastBreak, lines };
}

/** Offset of the next (or, backwards, previous) match of `query` from `from`, wrapping; −1 if none. */
export function findMatch(text: string, query: string, from: number, backwards = false): number {
  if (!query) return -1;
  const hay = text.toLowerCase();
  const needle = query.toLowerCase();
  if (backwards) {
    const i = hay.lastIndexOf(needle, Math.max(0, from - 1));
    return i !== -1 && i < from ? i : hay.lastIndexOf(needle);
  }
  const i = hay.indexOf(needle, from);
  return i !== -1 ? i : hay.indexOf(needle);
}

/** Number of matches of `query` in `text` (case ignored, not overlapping), and which one (1-based) starts at `at`. */
export function matchCount(text: string, query: string, at: number): { n: number; total: number } {
  if (!query) return { n: 0, total: 0 };
  const hay = text.toLowerCase();
  const needle = query.toLowerCase();
  let total = 0;
  let n = 0;
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) {
    total += 1;
    if (i <= at) n = total;
  }
  return { n, total };
}

/**
 * The JSON box used for every scenario file (human feedback; SCR-045): built-in search (Enter / Shift+Enter, or
 * Ctrl+F in the box) and a status bar with the caret's line and column and the line count. The
 * textarea stays uncontrolled so large pastes stay fast.
 */
export function JsonEditor({
  area,
  label = "JSON",
}: {
  readonly area: RefObject<HTMLTextAreaElement | null>;
  readonly label?: string;
}): JSX.Element {
  const [status, setStatus] = useState({ line: 1, col: 1, lines: 1 });
  const [query, setQuery] = useState("");
  const [found, setFound] = useState("");
  const update = (): void => {
    const el = area.current;
    if (el) setStatus(caretInfo(el.value, el.selectionStart));
  };
  const find = (backwards: boolean): void => {
    const el = area.current;
    if (!el || !query) return;
    const from = backwards ? el.selectionStart : el.selectionEnd;
    const at = findMatch(el.value, query, from, backwards);
    if (at < 0) {
      setFound("Not found");
      return;
    }
    el.focus();
    el.setSelectionRange(at, at + query.length);
    // Scroll the match into view: put its line about a third of the way down.
    const { line } = caretInfo(el.value, at);
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight) || 16;
    el.scrollTop = Math.max(0, (line - 1) * lineHeight - el.clientHeight / 3);
    const { n, total } = matchCount(el.value, query, at);
    setFound(`${String(n)}/${String(total)}`);
    update();
  };
  return (
    <div class="fp-json">
      <SearchBar
        query={query}
        found={found}
        onQuery={(q) => {
          setQuery(q);
          setFound("");
        }}
        onFind={find}
      />
      <textarea
        ref={area}
        class="fp-json__text"
        spellcheck={false}
        wrap="off"
        placeholder={`Paste or edit the ${label} here, then Validate JSON.`}
        aria-label={label}
        onInput={update}
        onKeyUp={update}
        onClick={update}
        onSelect={update}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
            e.preventDefault();
            (
              e.currentTarget.parentElement?.querySelector(
                ".fp-json__query",
              ) as HTMLInputElement | null
            )?.focus();
          }
        }}
      />
      <div class="fp-json__status" aria-live="off">
        Ln {status.line}, Col {status.col} · {status.lines} lines
      </div>
    </div>
  );
}

function SearchBar(props: {
  readonly query: string;
  readonly found: string;
  readonly onQuery: (q: string) => void;
  readonly onFind: (backwards: boolean) => void;
}): JSX.Element {
  return (
    <div class="fp-json__search">
      <input
        type="search"
        class="fp-json__query"
        placeholder="Search the JSON"
        aria-label="Search the JSON"
        value={props.query}
        onInput={(e) => {
          props.onQuery(e.currentTarget.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            props.onFind(e.shiftKey);
          }
        }}
      />
      <button
        type="button"
        class="ui-button ui-button--small"
        onClick={() => {
          props.onFind(true);
        }}
      >
        Previous
      </button>
      <button
        type="button"
        class="ui-button ui-button--small"
        onClick={() => {
          props.onFind(false);
        }}
      >
        Next
      </button>
      <span class="muted" aria-live="polite">
        {props.found}
      </span>
    </div>
  );
}

/** The result of a syntax check: ok, or what is wrong and where. */
export type JsonCheck = { readonly ok: true } | { readonly ok: false; readonly message: string };

/** Checks that `text` is JSON; on failure says what is wrong, with line and column when known. */
export function checkJson(text: string): JsonCheck {
  try {
    JSON.parse(text);
    return { ok: true };
  } catch (e) {
    const raw = e instanceof Error ? e.message : "Not valid JSON.";
    const at = /position (\d+)/.exec(raw);
    if (/line \d+/.test(raw)) return { ok: false, message: raw };
    const offset = at ? Number(at[1]) : guessOffset(raw, text);
    if (offset === undefined) return { ok: false, message: raw };
    const { line, col } = caretInfo(text, offset);
    return { ok: false, message: `${raw} (near line ${String(line)}, column ${String(col)})` };
  }
}

/** Browsers that omit the position quote the text around the error; find that text in `text`. */
function guessOffset(message: string, text: string): number | undefined {
  const m = /Unexpected token '(.)', "(.*)" is not valid JSON/s.exec(message);
  if (!m) return undefined;
  const snippet = (m[2] ?? "").replace(/^\.\.\./, "").replace(/\.\.\.$/, "");
  const at = text.indexOf(snippet);
  return at < 0 ? undefined : at + Math.max(0, snippet.indexOf(m[1] ?? ""));
}

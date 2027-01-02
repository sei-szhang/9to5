#!/usr/bin/env node
/**
 * Writes the table of contents of every Markdown file with two or more `##` sections: a
 * "**Contents:**" block above the first of them. Usage: node tools/toc.mjs (test/docs/toc.test.ts
 * fails when one is out of date).
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const MARK = "**Contents:**";
const WIDTH = 100;
/** Past this many sections a list reads better than one line of links. */
const INLINE_MAX = 20;

/** The anchor GitHub gives a heading. */
const slug = (title) =>
  title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");

/** The `##` headings of a file with their anchors, skipping code blocks. */
function sections(text) {
  const seen = new Map();
  const out = [];
  let fence = "";
  for (const line of text.split("\n")) {
    const opens = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence !== "") {
      if (opens?.startsWith(fence) && line.trim() === opens) fence = "";
      continue;
    }
    if (opens) {
      fence = opens;
      continue;
    }
    const heading = /^(#{1,6}) (.+)$/.exec(line);
    if (!heading) continue;
    const base = slug(heading[2]);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    if (heading[1] === "##") {
      const label = heading[2].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
      out.push({ label, anchor: n === 0 ? base : `${base}-${String(n)}` });
    }
  }
  return out;
}

/** The block for these sections. */
function block(found) {
  const links = found.map((s) => `[${s.label}](#${s.anchor})`);
  if (links.length > INLINE_MAX) return [MARK, "", ...links.map((l) => `- ${l}`)];
  const lines = [MARK];
  links.forEach((link, i) => {
    const item = i < links.length - 1 ? `${link} ·` : link;
    const last = lines[lines.length - 1];
    if (`${last} ${item}`.length <= WIDTH) lines[lines.length - 1] = `${last} ${item}`;
    else lines.push(item);
  });
  return lines;
}

/** The lines without the contents block they may already have. */
function without(lines) {
  const at = lines.findIndex((l) => l.startsWith(MARK));
  if (at < 0) return lines;
  let end = at;
  while (end < lines.length && lines[end] !== "") end += 1;
  // The list form has a blank line between the mark and its items.
  if (lines[at] === MARK && lines[end + 1]?.startsWith("- [")) {
    end += 1;
    while (end < lines.length && lines[end] !== "") end += 1;
  }
  return [...lines.slice(0, at), ...lines.slice(end + 1)];
}

/** The text with its contents block up to date. */
export function withContents(text) {
  const found = sections(text);
  const lines = without(text.split("\n"));
  if (found.length < 2) return lines.join("\n");
  const first = lines.findIndex((l) => l.startsWith("## "));
  return [...lines.slice(0, first), ...block(found), "", ...lines.slice(first)].join("\n");
}

/** Every Markdown file of the repository. */
export const markdownFiles = () =>
  execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "*.md"])
    .toString()
    .split("\n")
    .filter((f) => f !== "" && existsSync(f));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const file of markdownFiles()) {
    const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const next = withContents(text);
    if (next !== text) {
      writeFileSync(file, next);
      console.log(file);
    }
  }
}

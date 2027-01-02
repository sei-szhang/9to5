/**
 * Moves the entries of docs/history/entries/ into the spec change requests and the decisions log, in
 * number order, and deletes their files (D-1480). Usage: node tools/fold-history.mjs
 */
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { withContents } from "./toc.mjs";

const HISTORY = join(fileURLToPath(new URL("..", import.meta.url)), "docs/history");
const ENTRIES = join(HISTORY, "entries");

for (const [prefix, log] of [
  ["SCR", "spec-change-requests.md"],
  ["D", "decisions-log.md"],
]) {
  const files = readdirSync(ENTRIES)
    .map((name) => ({ name, number: Number(new RegExp(`^${prefix}-(\\d+)`).exec(name)?.[1]) }))
    .filter((f) => !Number.isNaN(f.number))
    .sort((a, b) => a.number - b.number);
  if (files.length === 0) continue;
  const path = join(HISTORY, log);
  // A link from an entry starts one folder deeper than the log does.
  const added = files.map((f) =>
    readFileSync(join(ENTRIES, f.name), "utf8").trim().replaceAll("](../../", "](../"),
  );
  writeFileSync(
    path,
    withContents(`${[readFileSync(path, "utf8").trimEnd(), ...added].join("\n\n")}\n`),
  );
  for (const f of files) rmSync(join(ENTRIES, f.name));
  console.log(`${log}: ${String(files.length)} added`);
}

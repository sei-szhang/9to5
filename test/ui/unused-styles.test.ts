import { globSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (pattern: string, skip?: RegExp): string =>
  globSync(pattern)
    .filter((f) => !skip?.test(f))
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");

it("every style class is used by the app", () => {
  const code = read("src/**/*.{ts,tsx}", /\.test\.ts$/);
  const css = read("src/**/*.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const names = new Set(
    [...css.matchAll(/\.(-?[a-z_][\w-]*)(?=[^{}]*\{)/gi)].map((m) => m[1] ?? ""),
  );
  /** Written out, or built from a prefix such as `chip--${kind}`. */
  const used = (name: string): boolean =>
    new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(code) ||
    [...name.matchAll(/-/g)].some((m) => code.includes(`${name.slice(0, m.index + 1)}\${`));
  expect([...names].filter((n) => !used(n))).toEqual([]);
});

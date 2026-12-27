import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Words that stay small inside a title, though not at its start or end. */
const SMALL = new Set(
  "a an the and or nor but of to in on at for with by from as per vs".split(" "),
);

/** The words of a title that should begin with a capital and do not. */
function uncapitalized(title: string): string[] {
  const words = title.split(" ");
  return words.filter((word, i) => {
    const edge = i === 0 || i === words.length - 1 || /[:.?!—–]$/.test(words[i - 1] ?? "");
    const first = word.replace(/^[^\p{L}\p{N}]+/u, "");
    if (!edge && SMALL.has(first.replace(/[^\p{L}]+$/u, ""))) return false;
    // A word with a capital anywhere (iPad) or one that starts with a digit is left as written.
    return /^\p{Ll}/u.test(first) && !/\p{Lu}/u.test(first);
  });
}

interface Bank {
  readonly tasks: readonly { readonly title: string }[];
  readonly epics?: readonly { readonly name: string }[];
}

describe("task and epic names (SCR-1970)", () => {
  const banks = ["tutorial", "story", "challenge"].flatMap((shelf) =>
    readdirSync(`content/${shelf}`, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => `content/${shelf}/${e.name}/lib/task-bank.json`),
  );

  it.each(banks)("are title case in %s", (path) => {
    const bank = JSON.parse(readFileSync(path, "utf8")) as Bank;
    const names = [...bank.tasks.map((t) => t.title), ...(bank.epics ?? []).map((e) => e.name)];
    expect(names.filter((n) => uncapitalized(n).length > 0)).toEqual([]);
  });
});

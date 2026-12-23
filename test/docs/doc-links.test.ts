/** Every link in the Markdown files resolves, and `docs/README.md` lists every document. */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { posix } from "node:path";
import { describe, expect, it } from "vitest";

const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"])
  .toString()
  .split("\n")
  .filter((f) => f.endsWith(".md") && existsSync(f));

/** The text without code blocks and code spans, where brackets are not links. */
const prose = (file: string): string =>
  readFileSync(file, "utf8")
    .replace(/^```[\s\S]*?^```/gm, "")
    .replace(/`[^`\n]*`/g, "code");

/** The anchors GitHub gives the headings of a file. */
function anchors(file: string): Set<string> {
  const seen = new Map<string, number>();
  const out = new Set<string>();
  const text = readFileSync(file, "utf8").replace(/^```[\s\S]*?^```/gm, "");
  for (const [, title = ""] of text.matchAll(/^#{1,6} (.+)$/gm)) {
    const slug = title
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, "")
      .replace(/\s/g, "-");
    const n = seen.get(slug) ?? 0;
    seen.set(slug, n + 1);
    out.add(n === 0 ? slug : `${slug}-${String(n)}`);
  }
  return out;
}

/** The local links of a file as repository paths with their anchors. */
function links(file: string): { target: string; anchor: string; raw: string }[] {
  return [...prose(file).matchAll(/(?:\]\(|(?:src|href)=")([^)"\s]+)/g)]
    .map(([, raw = ""]) => raw)
    .filter((raw) => !/^[a-z]+:/i.test(raw))
    .map((raw) => {
      const [path = "", anchor = ""] = raw.split("#");
      const target = path === "" ? file : posix.join(posix.dirname(file), path).replace(/\/$/, "");
      return { target, anchor, raw };
    });
}

/** A new log entry's file, with its number. */
const ENTRY = /^docs\/history\/entries\/((?:SCR|D)-\d+)-[a-z0-9-]+\.md$/;

describe("documentation", () => {
  it("has no broken links", () => {
    const broken = files.flatMap((file) =>
      links(file)
        .filter(
          ({ target, anchor }) =>
            !existsSync(target) ||
            (anchor !== "" && target.endsWith(".md") && !anchors(target).has(anchor)),
        )
        .map(({ raw }) => `${file}: ${raw}`),
    );
    expect(broken).toEqual([]);
  });

  it("lists every document in docs/README.md", () => {
    const listed = new Set(links("docs/README.md").map((l) => l.target));
    // New log entries come and go, so the folder's README stands for them (D-1480).
    const docs = files.filter(
      (f) => f.startsWith("docs/") && f !== "docs/README.md" && !ENTRY.test(f),
    );
    expect(docs.filter((f) => !listed.has(f))).toEqual([]);
  });

  it("names each new log entry by the number in its heading", () => {
    const wrong = files
      .filter((f) => f.startsWith("docs/history/entries/") && !f.endsWith("/README.md"))
      .filter((f) => {
        const number = ENTRY.exec(f)?.[1];
        return number === undefined || !readFileSync(f, "utf8").startsWith(`## ${number}: `);
      });
    expect(wrong).toEqual([]);
  });

  it("keeps only the master page directly in docs/", () => {
    expect(files.filter((f) => posix.dirname(f) === "docs")).toEqual(["docs/README.md"]);
  });

  it("is linked from the repository README", () => {
    expect(links("README.md").map((l) => l.target)).toContain("docs/README.md");
  });
});

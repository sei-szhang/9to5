import { describe, expect, it } from "vitest";
import { tabLabels } from "./formats";
import { checkVersions, currentVersion } from "./versions";

const check = (name: string, text: string): string[] =>
  checkVersions(new Map([[name, text]])).map((p) => p.message);

describe("JSON version check (SCR-054)", () => {
  it("accepts files at the current version", () => {
    const text = JSON.stringify({ format: "9to5-setup", version: currentVersion("9to5-setup") });
    expect(check("cfg/setup.json", text)).toEqual([]);
    expect(check("a.scnr", '{"format":"9to5-scenario","version":3}')).toEqual([]);
    expect(check("f.json", '{"format":"9to5-blueprint","version":2}')).toEqual([]);
  });

  it("says what to change in a version 1 blueprint (SCR-200)", () => {
    const [message] = check("f.json", '{"format":"9to5-blueprint","version":1}');
    expect(message).toContain('remove every "restricted" field');
  });

  it("flags an older version with the current one and how to fix it", () => {
    const [message] = check("cfg/setup.json", '{"format":"9to5-setup","version":2}');
    expect(message).toContain("version 2");
    expect(message).toContain("current schema is version 3");
    expect(message).toContain("Create from AI");
  });

  it("flags a newer version, a missing version, a missing or unknown format", () => {
    expect(check("a.json", '{"format":"9to5-setup","version":9}')[0]).toContain("newer");
    expect(check("a.json", '{"format":"9to5-setup"}')[0]).toContain('no numeric "version"');
    expect(check("a.json", "{}")[0]).toContain('no "format"');
    expect(check("a.json", '{"format":"other","version":1}')[0]).toContain("does not know");
    expect(check("a.json", '{"format":"9to5-floorplan","version":1}')[0]).toContain("blueprint");
  });

  it("leaves invalid JSON to Validate JSON", () => {
    expect(check("a.json", "{ nope")).toEqual([]);
  });
});

describe("short tab names", () => {
  it("names a tab after its format and keeps base names when two files share one", () => {
    const formats: Record<string, string> = {
      "lib/people-bank.json": "9to5-people-bank",
      "cfg/a.json": "9to5-furnishing-layout",
      "cfg/b-extra.json": "9to5-furnishing-layout",
    };
    const labels = tabLabels(Object.keys(formats), (n) => formats[n]);
    expect(labels.get("lib/people-bank.json")).toBe("People");
    expect(labels.get("cfg/a.json")).toBe("Furnishings: a");
    expect(labels.get("cfg/b-extra.json")).toBe("Furnishings: b-extra");
  });
});

describe("presets", () => {
  it("pass the version check", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const files = new Map<string, string>();
    const walk = (dir: string): void => {
      for (const n of readdirSync(dir)) {
        const p = `${dir}/${n}`;
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(json|scnr)$/.test(n)) files.set(p, readFileSync(p, "utf8"));
      }
    };
    walk("content/test");
    walk("content/premade");
    expect(files.size).toBeGreaterThan(10);
    expect(checkVersions(files)).toEqual([]);
  });
});

import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ContentPack } from "../../src/content";

/** Path of the bundled sample pack. */
export const SAMPLE_PACK_PATH = "content/sample-engineering.9to5pack.json";

/** Fresh copy of the sample pack. */
export function samplePack(): ContentPack {
  return JSON.parse(readFileSync(SAMPLE_PACK_PATH, "utf8")) as ContentPack;
}

/** Output of the reference validator `tools/validate-content-pack.mjs`. */
export interface ReferenceOutput {
  readonly errors: string[];
  readonly warnings: string[];
  readonly report: Record<string, unknown>;
}

/** Runs the reference validator on a pack object. */
export function runReference(pack: unknown): ReferenceOutput {
  const dir = mkdtempSync(join(tmpdir(), "9to5-pack-"));
  const file = join(dir, "pack.json");
  writeFileSync(file, JSON.stringify(pack));
  let stdout: string;
  try {
    stdout = execFileSync(process.execPath, ["tools/validate-content-pack.mjs", file], {
      encoding: "utf8",
    });
  } catch (error) {
    stdout = (error as { stdout?: string }).stdout ?? "";
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const jsonEnd = stdout.indexOf("\n}\n") + 2;
  const summary = JSON.parse(stdout.slice(0, jsonEnd)) as { report: Record<string, unknown> };
  const lines = stdout.slice(jsonEnd).split("\n");
  return {
    errors: lines.filter((l) => l.startsWith("ERROR   ")).map((l) => l.slice(8)),
    warnings: lines.filter((l) => l.startsWith("WARNING ")).map((l) => l.slice(8)),
    report: summary.report,
  };
}

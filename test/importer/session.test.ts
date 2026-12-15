import { describe, expect, it } from "vitest";
import type { OcrResult } from "../../src/core";
import { DEFAULT_PROFILE, ImportSession, analyze, type FloorDraft } from "../../src/importer";
import { loadFixtureRaster } from "../helpers/importer";

/** Draft without timings, which differ between runs. */
function stable(d: FloorDraft): string {
  return JSON.stringify({ ...d, diagnostics: { ...d.diagnostics, timingsMs: {} } });
}

function stubOcr(session: { crops: readonly { id: string }[] }): OcrResult[] {
  return session.crops.map((c, i) => ({ id: c.id, text: i === 0 ? "1O1" : "", confidence: 0.8 }));
}

describe("ImportSession", () => {
  it("analyzes, re-runs from S5 and S7, and assembles a draft with an overlay", async () => {
    const raster = await loadFixtureRaster("floor1");
    const session = new ImportSession();
    const progress: number[] = [];
    const first = session.analyze(raster, "hash", DEFAULT_PROFILE, {
      onProgress: (f) => progress.push(f),
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.value.width).toBe(raster.width);
    expect(first.value.crops.length).toBeGreaterThan(0);
    expect(progress.at(-1)).toBe(1);
    expect(progress.every((p, i) => i === 0 || p >= (progress[i - 1] ?? 0))).toBe(true);

    const a = session.assemble(stubOcr(first.value), "f1");
    expect(a.ok).toBe(true);
    if (!a.ok) return;
    expect(a.value.overlay.width).toBe(raster.width);
    expect(a.value.overlay.data.length).toBe(raster.data.length);
    expect(a.value.draft.rooms.length).toBe(7); // six labeled rooms and the corridor
    expect(a.value.draft.diagnostics.counts.doors).toBe(6);

    const rerun = session.rerun("s07-scale", {});
    expect(rerun.ok).toBe(true);
    const again = session.assemble(stubOcr(first.value), "f1");
    expect(again.ok && stable(again.value.draft)).toBe(stable(a.value.draft));

    const harsh = session.rerun("s05-ink", { minWallLenPx: 400 });
    expect(harsh.ok).toBe(true);
    const fewer = session.assemble([], "f1");
    expect(fewer.ok && fewer.value.draft.walls.length).toBeLessThan(a.value.draft.walls.length);
  }, 30_000);

  it("reports errors before an analysis and for empty images", () => {
    const session = new ImportSession();
    expect(session.assemble([], "f1").ok).toBe(false);
    expect(session.rerun("s07-scale", {}).ok).toBe(false);
    const empty = session.analyze(
      { width: 0, height: 0, data: new Uint8ClampedArray() },
      "h",
      DEFAULT_PROFILE,
    );
    expect(!empty.ok && empty.error.code).toBe("IMP_E_EMPTY");
  });

  it("stops between stages when aborted", async () => {
    const raster = await loadFixtureRaster("floor1");
    const controller = new AbortController();
    const r = analyze(
      { raster, imageHash: "h", profile: DEFAULT_PROFILE },
      {
        signal: controller.signal,
        onProgress: (_f, stage) => {
          if (stage === "s02-badges") controller.abort();
        },
      },
    );
    expect(!r.ok && r.error.code).toBe("IMP_E_ABORTED");
  });

  it("is deterministic: two runs give byte-identical drafts (doc 05 §11)", async () => {
    const raster = await loadFixtureRaster("floor2", "webp");
    const run = (): string => {
      const s = new ImportSession();
      const r = s.analyze(raster, "h", DEFAULT_PROFILE);
      if (!r.ok) throw new Error(r.error.message);
      const a = s.assemble(stubOcr(r.value), "f2");
      if (!a.ok) throw new Error(a.error.message);
      return stable(a.value.draft) + Buffer.from(a.value.overlay.data).toString("base64");
    };
    expect(run()).toBe(run());
  }, 30_000);
});

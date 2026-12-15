import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, analyze, type RasterRGBA } from "../../src/importer";
import { loadFixtureRaster } from "../helpers/importer";

/** Budget for S0–S9 on a 1,600 × 1,100 floor (doc 05 §11, doc 10 §3). */
const BUDGET_MS = 5000;
const WIDTH = 1600;
const HEIGHT = 1100;

/** Floor 1 tiled 2 × 2 on a white 1,600 × 1,100 canvas. */
function tiled(src: RasterRGBA): RasterRGBA {
  const data = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(255);
  for (let ty = 0; ty < 2; ty += 1) {
    for (let tx = 0; tx < 2; tx += 1) {
      for (let y = 0; y < src.height; y += 1) {
        const row = src.data.subarray(y * src.width * 4, (y + 1) * src.width * 4);
        data.set(row, ((ty * src.height + y) * WIDTH + tx * src.width) * 4);
      }
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}

describe("importer performance", () => {
  it("runs S0–S9 on a 1,600 × 1,100 floor within 5 s", async () => {
    const raster = tiled(await loadFixtureRaster("floor1"));
    const t0 = performance.now();
    const r = analyze(
      { raster, imageHash: "perf", profile: DEFAULT_PROFILE },
      { clock: performance },
    );
    const ms = performance.now() - t0;
    if (r.ok) console.log("TIMINGS", JSON.stringify(r.value.timings));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.value.rooms.rooms.length).toBeGreaterThanOrEqual(4 * 6);
    expect(ms).toBeLessThan(BUDGET_MS);
  }, 30_000);
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadBytes } from "./asset-download";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const answer = (status: number): Response =>
  new Response(status === 200 ? new Uint8Array([1, 2]) : "", { status });

describe("downloadBytes", () => {
  it("tries a failed download again", async () => {
    vi.useFakeTimers();
    const ask = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("offline"))
      .mockResolvedValueOnce(answer(503))
      .mockResolvedValueOnce(answer(200));
    vi.stubGlobal("fetch", ask);
    const got = downloadBytes("./assets/a.glb");
    await vi.runAllTimersAsync();
    expect(await got).toEqual(new Uint8Array([1, 2]));
    expect(ask).toHaveBeenCalledTimes(3);
  });

  it("says what to do after the last try", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answer(404)));
    const got = expect(downloadBytes("./assets/a.glb")).rejects.toThrow("reload the page");
    await vi.runAllTimersAsync();
    await got;
  });
});

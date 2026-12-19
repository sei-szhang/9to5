import { describe, expect, it } from "vitest";
import { crc32, makeZip } from "./zip";

const text = (s: string): Uint8Array => new TextEncoder().encode(s);

describe("zip writer", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(text("123456789"))).toBe(0xcbf43926);
  });

  it("writes stored entries that a reader can find again", () => {
    const zip = makeZip([
      { path: "mine/scenario.json", data: text("{}") },
      { path: "mine/furnishing-assets/a.glb", data: new Uint8Array([1, 2, 3]) },
    ]);
    const view = new DataView(zip.buffer);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    let at = view.getUint32(end + 16, true);
    const names: string[] = [];
    for (let i = 0; i < 2; i += 1) {
      expect(view.getUint32(at, true)).toBe(0x02014b50);
      const nameLen = view.getUint16(at + 28, true);
      names.push(new TextDecoder().decode(zip.slice(at + 46, at + 46 + nameLen)));
      const local = view.getUint32(at + 42, true);
      expect(view.getUint32(local, true)).toBe(0x04034b50);
      at += 46 + nameLen;
    }
    expect(names).toEqual(["mine/scenario.json", "mine/furnishing-assets/a.glb"]);
  });
});

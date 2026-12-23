import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { jsonSizeProblems, MAX_JSON_CHARS } from "../src/app/scenarios/limits";
import { defaultSettings, parseSettings, settingsToStore } from "../src/core";
import { offlineUrl } from "../src/render/gltf";
import { glbProblem, MAX_GLB_BYTES } from "../src/workweek";
import { imageFileProblem } from "../src/workweek/images";

/** A GLB whose JSON chunks are the documents given. */
function glb(...docs: object[]): Uint8Array {
  const chunks = docs.map((doc) => {
    const text = JSON.stringify(doc);
    return new TextEncoder().encode(text.padEnd(Math.ceil(text.length / 4) * 4, " "));
  });
  const size = chunks.reduce((n, c) => n + 8 + c.length, 12);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0x46546c67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, size, true);
  let at = 12;
  for (const chunk of chunks) {
    view.setUint32(at, chunk.length, true);
    view.setUint32(at + 4, 0x4e4f534a, true);
    out.set(chunk, at + 8);
    at += 8 + chunk.length;
  }
  return out;
}

/** The start of a PNG of the given size. */
function png(width: number, height: number): Uint8Array {
  const out = new Uint8Array(24);
  out.set([0x89, 0x50, 0x4e, 0x47]);
  new DataView(out.buffer).setUint32(16, width);
  new DataView(out.buffer).setUint32(20, height);
  return out;
}

/** The start of a JPEG of the given size: a short APP0 segment, then the frame header. */
function jpeg(width: number, height: number): Uint8Array {
  return new Uint8Array([
    ...[0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 17, 8],
    ...[height >> 8, height & 255, width >> 8, width & 255, 3],
  ]);
}

describe("Scenario files from other people (SCR-1360)", () => {
  const asset = { version: "2.0" };

  it("refuses a model that names anything outside itself", () => {
    expect(glbProblem(glb({ asset, images: [{ uri: "data:image/png;base64,AA==" }] }))).toBe(
      undefined,
    );
    for (const uri of ["https://example.com/a.png", "//example.com/a", "a.bin", 7]) {
      expect(glbProblem(glb({ asset, images: [{ uri }] }))).toMatch(/outside/);
      expect(glbProblem(glb({ asset, buffers: [{ uri }] }))).toMatch(/outside/);
    }
    // A second JSON chunk would be the one the loader reads.
    expect(glbProblem(glb({ asset }, { asset }))).toBe("is not a valid GLB file");
  });

  it("never lets the model loader reach the network", () => {
    expect(offlineUrl("https://example.com/a.png")).toBe("data:,");
    expect(offlineUrl("a.bin")).toBe("data:,");
    expect(offlineUrl("blob:null/1234")).toBe("blob:null/1234");
  });

  it("limits the size of models, pictures and JSON files", () => {
    expect(glbProblem(new Uint8Array(MAX_GLB_BYTES + 1))).toMatch(/larger/);
    expect(imageFileProblem("a.png", png(4096, 4096))).toBeUndefined();
    expect(imageFileProblem("a.png", png(4097, 10))).toMatch(/4096/);
    expect(imageFileProblem("a.jpg", jpeg(640, 480))).toBeUndefined();
    expect(imageFileProblem("a.jpg", jpeg(10, 30_000))).toMatch(/4096/);
    const big = "x".repeat(MAX_JSON_CHARS);
    expect(jsonSizeProblems(new Map([["a.json", { big }]]))).toHaveLength(1);
    expect(jsonSizeProblems(new Map(), new Map([["b.json", `${big}x`]]))).toHaveLength(1);
    expect(jsonSizeProblems(new Map([["c.json", {}]]))).toHaveLength(0);
  });

  it("accepts every shipped model", () => {
    for (const list of ["content/test", "content/premade", "src/game/props"]) {
      for (const name of readdirSync(list, { recursive: true, encoding: "utf8" })) {
        if (name.endsWith(".glb"))
          expect(glbProblem(new Uint8Array(readFileSync(`${list}/${name}`))), name).toBeUndefined();
      }
    }
  });
});

describe("Remember key on this device (SCR-1361)", () => {
  const withKey = (rememberKey: boolean) => {
    const settings = defaultSettings();
    settings.llm.apiKey = "test-key";
    settings.llm.rememberKey = rememberKey;
    return settings;
  };
  const read = (data: unknown) => {
    const parsed = parseSettings(data);
    if (!parsed.ok) throw new Error(parsed.error.message);
    return parsed.value.llm;
  };

  it("is off by default, and then the key is not stored", () => {
    expect(defaultSettings().llm.rememberKey).toBe(false);
    expect(settingsToStore(withKey(false)).llm.apiKey).toBe("");
    expect(settingsToStore(withKey(true)).llm.apiKey).toBe("test-key");
  });

  it("keeps a key that was stored before the choice existed", () => {
    expect(read({ llm: { apiKey: "test-key" } })).toMatchObject({
      apiKey: "test-key",
      rememberKey: true,
    });
    expect(read({ llm: { apiKey: "" } }).rememberKey).toBe(false);
    expect(read(settingsToStore(withKey(false)))).toMatchObject({
      apiKey: "",
      rememberKey: false,
    });
  });
});

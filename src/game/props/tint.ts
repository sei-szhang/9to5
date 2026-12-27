/** A color of the world's own mixed into a base library model (SCR-2200). */

/** One channel of `#rrggbb` as linear light, which glTF wants. */
function linear(hex: string, at: number): number {
  const c = parseInt(hex.slice(at, at + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

interface Gltf {
  readonly materials?: readonly { pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
}

/** The GLB with `tint` mixed half and half into every material's color. */
export function tintGlb(bytes: Uint8Array, tint: string): Uint8Array<ArrayBuffer> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const length = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length))) as Gltf;
  const mix = [1, 3, 5].map((at) => linear(tint, at));
  for (const m of json.materials ?? []) {
    const color = m.pbrMetallicRoughness?.baseColorFactor;
    if (color) for (let i = 0; i < 3; i += 1) color[i] = ((color[i] ?? 1) + (mix[i] ?? 1)) / 2;
  }
  const text = new TextEncoder().encode(JSON.stringify(json));
  // A GLB chunk ends on a multiple of four bytes, filled with spaces.
  const padded = text.length + ((4 - (text.length % 4)) % 4);
  const rest = bytes.subarray(20 + length);
  const out = new Uint8Array(20 + padded + rest.length);
  out.set(bytes.subarray(0, 20));
  out.fill(0x20, 20, 20 + padded);
  out.set(text, 20);
  out.set(rest, 20 + padded);
  const head = new DataView(out.buffer);
  head.setUint32(8, out.length, true);
  head.setUint32(12, padded, true);
  return out;
}

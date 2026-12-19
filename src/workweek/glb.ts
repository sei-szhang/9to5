/** Minimal GLB reading for validation: the JSON chunk and its material variant names. */

const MAGIC = 0x46546c67; // "glTF"
const JSON_CHUNK = 0x4e4f534a; // "JSON"

/** The glTF JSON of a GLB file, or undefined when the bytes are not a GLB. */
export function glbJson(bytes: Uint8Array): Record<string, unknown> | undefined {
  if (bytes.byteLength < 20) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== MAGIC || view.getUint32(16, true) !== JSON_CHUNK)
    return undefined;
  const length = view.getUint32(12, true);
  if (20 + length > bytes.byteLength) return undefined;
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length)));
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}

/** Names of the `KHR_materials_variants` variants (palettes) a GLB declares. */
export function glbVariants(bytes: Uint8Array): string[] {
  const json = glbJson(bytes);
  const ext = (json?.extensions as Record<string, unknown> | undefined)?.KHR_materials_variants as
    { variants?: { name?: unknown }[] } | undefined;
  return (ext?.variants ?? []).flatMap((v) => (typeof v.name === "string" ? [v.name] : []));
}

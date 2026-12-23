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

/** The largest model file, in bytes. */
export const MAX_GLB_BYTES = 2_000_000;

/** How many JSON chunks the GLB holds. A sound one holds exactly one. */
function jsonChunks(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let found = 0;
  for (let at = 12; at + 8 <= bytes.byteLength; at += 8 + view.getUint32(at, true)) {
    if (view.getUint32(at + 4, true) === JSON_CHUNK) found += 1;
  }
  return found;
}

/** True when a buffer or image of the glTF names a file or address instead of holding its data. */
function pointsOutside(json: Record<string, unknown>): boolean {
  return [json.buffers, json.images].some(
    (list) =>
      Array.isArray(list) &&
      list.some((item: unknown) => {
        const uri = (item as { uri?: unknown } | null)?.uri;
        return uri !== undefined && !(typeof uri === "string" && /^data:/i.test(uri));
      }),
  );
}

/**
 * Why the bytes cannot be used as a model, or undefined when they can. Scenario files can come from
 * other people, so a model must hold all of its data: it may not name anything to be fetched.
 */
export function glbProblem(bytes: Uint8Array): string | undefined {
  if (bytes.byteLength > MAX_GLB_BYTES) return "is larger than 2 MB";
  const json = glbJson(bytes);
  if (json === undefined || jsonChunks(bytes) !== 1) return "is not a valid GLB file";
  return pointsOutside(json) ? "points to a file or address outside itself" : undefined;
}

/** Names of the `KHR_materials_variants` variants (palettes) a GLB declares. */
export function glbVariants(bytes: Uint8Array): string[] {
  const json = glbJson(bytes);
  const ext = (json?.extensions as Record<string, unknown> | undefined)?.KHR_materials_variants as
    { variants?: { name?: unknown }[] } | undefined;
  return (ext?.variants ?? []).flatMap((v) => (typeof v.name === "string" ? [v.name] : []));
}

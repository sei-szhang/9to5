import { BUILTIN_CLIPS } from "../../workweek";

const FILES = import.meta.glob<string>("./builtin/*.mp3", {
  eager: true,
  import: "default",
  query: "?inline",
});

/** The data URL of each built-in clip, by id (SCR-821). Each file is in the build once. */
export const BUILTIN_URLS: ReadonlyMap<string, string> = new Map(
  BUILTIN_CLIPS.flatMap((c) => {
    const url = FILES[`./builtin/${c.file}`];
    return url === undefined ? [] : [[c.id, url] as const];
  }),
);

const decoded = new Map<string, Uint8Array>();

/** A built-in clip's bytes, decoded when first asked for. */
export function builtinBytes(id: string): Uint8Array | undefined {
  const url = BUILTIN_URLS.get(id);
  if (url === undefined) return undefined;
  let bytes = decoded.get(id);
  if (!bytes) {
    bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
    decoded.set(id, bytes);
  }
  return bytes;
}

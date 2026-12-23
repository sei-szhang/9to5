/**
 * The built-in models of the objects that offer a minigame (SCR-1051), one per game, made by
 * tools/make-game-props.mjs. A furnishing shows one with `"modelKey": "game-<name>"`.
 */
import { GAME_PROP_KEYS } from "../../workweek";

const FILES = import.meta.glob<string>("./*.glb", {
  eager: true,
  import: "default",
  query: "?inline",
});

/** The key a built-in model is loaded under, beside the scenario's own asset paths. */
export function builtinAssetKey(modelKey: string): string {
  return `builtin:${modelKey}`;
}

/** The GLB of a built-in model key; undefined for any other key. */
export function builtinProp(modelKey: string | undefined): ArrayBuffer | undefined {
  if (modelKey === undefined || !GAME_PROP_KEYS.includes(modelKey)) return undefined;
  const url = FILES[`./${modelKey.slice("game-".length)}.glb`];
  if (url === undefined) return undefined;
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

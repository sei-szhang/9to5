/**
 * The built-in models: those of the objects that offer a minigame (SCR-1051), one per game, made by
 * tools/make-game-props.mjs, shown with `"modelKey": "game-<name>"`; and the base library of
 * everyday furniture in ./base (SCR-2200), shown with `"modelKey": "base-<name>"` and an optional
 * `tint`. Each file is in the build once, however many worlds use it.
 */
import { BASE_MODELS, GAME_PROP_KEYS } from "../../workweek";
import { tintGlb } from "./tint";

const FILES = import.meta.glob<string>(["./*.glb", "./base/*.glb"], {
  eager: true,
  import: "default",
  query: "?inline",
});

/** The key a built-in model is loaded under, beside the world's own asset paths. */
export function builtinAssetKey(modelKey: string, tint?: string): string {
  return tint === undefined ? `builtin:${modelKey}` : `builtin:${modelKey}${tint}`;
}

/** The file of a built-in model key. */
function fileOf(modelKey: string): string | undefined {
  if (GAME_PROP_KEYS.includes(modelKey)) return `./${modelKey.slice("game-".length)}.glb`;
  return BASE_MODELS.has(modelKey) ? `./base/${modelKey.slice("base-".length)}.glb` : undefined;
}

/** The GLB of a built-in model key, tinted when asked; undefined for any other key. */
export function builtinProp(modelKey: string | undefined, tint?: string): ArrayBuffer | undefined {
  const url = FILES[fileOf(modelKey ?? "") ?? ""];
  if (url === undefined) return undefined;
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return tint === undefined ? out.buffer : tintGlb(out, tint).buffer;
}

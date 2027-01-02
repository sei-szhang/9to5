/**
 * The built-in models: those of the objects that offer a minigame (SCR-1051), one per game, made by
 * tools/make-game-props.mjs, shown with `"modelKey": "game-<name>"`; and the base library of
 * everyday furniture in ./base (SCR-2200), shown with `"modelKey": "base-<name>"` and an optional
 * `tint`. Each file is in the build once, however many worlds use it. In the hosted version each
 * is a file beside the page, downloaded by {@link loadBuiltinProps} before it is drawn (SCR-2550).
 */
import { downloadBytes } from "../../platform";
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

const downloaded = new Map<string, Uint8Array>();

function bytesOf(url: string): Uint8Array<ArrayBuffer> | undefined {
  if (!url.startsWith("data:")) return downloaded.get(url)?.slice();
  const bin = atob(url.slice(url.indexOf(",") + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Downloads the models of the objects that offer a minigame and of the base library keys in
 * `wanted` (every one without it). Does nothing where the models are in the page.
 */
export async function loadBuiltinProps(wanted?: ReadonlySet<string>): Promise<void> {
  const keys = [...GAME_PROP_KEYS, ...[...BASE_MODELS.keys()].map((name) => `base-${name}`)];
  const urls = keys
    .filter((key) => !wanted || key.startsWith("game-") || wanted.has(key))
    .flatMap((key) => {
      const url = FILES[fileOf(key) ?? ""];
      return url === undefined || url.startsWith("data:") || downloaded.has(url) ? [] : [url];
    });
  await Promise.all(urls.map(async (url) => downloaded.set(url, await downloadBytes(url))));
}

/** The GLB of a built-in model key, tinted when asked; undefined for any other key. */
export function builtinProp(modelKey: string | undefined, tint?: string): ArrayBuffer | undefined {
  const url = FILES[fileOf(modelKey ?? "") ?? ""];
  const out = url === undefined ? undefined : bytesOf(url);
  if (!out) return undefined;
  return tint === undefined ? out.buffer : tintGlb(out, tint).buffer;
}

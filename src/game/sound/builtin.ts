import { BUILTIN_CLIPS } from "../../workweek";
import { isSongUrl } from "./songs";

const FILES = import.meta.glob<string>("./builtin/**/*.mp3", {
  eager: true,
  import: "default",
  query: "?inline",
});

/**
 * The interface's own sounds: not clips a sound layout can name (SCR-1002). Besides windows and
 * apps, these are picked up collectibles and task items, and what the hands do in a minigame (SCR-1120).
 */
export const UI_SOUNDS = [
  "app-open",
  "ui-key",
  "collect-new",
  "collect-again",
  "pickup",
  "start",
  "tap",
  "tick",
  "flip",
  "swish",
  "scribble",
  "snap",
  "plug",
  "staple",
  "thud",
  "good",
  "bad",
  "splash",
  "day-pass",
  "day-fail",
  // A perk in the lobby's Perks popup (SCR-2610).
  "perk-enable",
  "perk-disable",
  "perk-equip",
  "perk-unequip",
] as const;
/** One of them. */
export type UiSound = (typeof UI_SOUNDS)[number];

/**
 * The data URL of each built-in clip, by id (SCR-821). Each file is in the build once. In the web
 * build a music track is a path to its file instead (SCR-1280).
 */
export const BUILTIN_URLS: ReadonlyMap<string, string> = new Map(
  [
    ...BUILTIN_CLIPS,
    ...UI_SOUNDS.map((name) => ({ id: `game-${name}`, file: `sfx-${name}.mp3` })),
  ].flatMap((c) => {
    const url = FILES[`./builtin/${c.file}`];
    return url === undefined ? [] : [[c.id, url] as const];
  }),
);

const decoded = new Map<string, Uint8Array>();

/** A built-in clip's bytes, decoded when first asked for; undefined for a song still to download. */
export function builtinBytes(id: string): Uint8Array | undefined {
  const url = BUILTIN_URLS.get(id);
  if (url === undefined || isSongUrl(url)) return undefined;
  let bytes = decoded.get(id);
  if (!bytes) {
    bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (c) => c.charCodeAt(0));
    decoded.set(id, bytes);
  }
  return bytes;
}

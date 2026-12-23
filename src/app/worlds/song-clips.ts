import { dirOf, type World } from "../../workweek";
import type { WorldFolder } from "./bundled";

/** Web build: the world's clips that are files beside the page, by clip id (SCR-1280). */
export function songClips(folder: WorldFolder, world: World): Map<string, string> | undefined {
  const bank = world.files.setup.files.audioBank;
  if (!folder.songs || bank === undefined) return undefined;
  const out = new Map<string, string>();
  for (const clip of world.files.audioBank?.clips ?? []) {
    const url = folder.songs.get(dirOf(bank) + clip.file);
    if (url !== undefined) out.set(clip.id, url);
  }
  return out;
}

import { dirOf, type Scenario } from "../../workweek";
import type { ScenarioFolder } from "./bundled";

/** Web build: the scenario's clips that are files beside the page, by clip id (SCR-1280). */
export function songClips(
  folder: ScenarioFolder,
  scenario: Scenario,
): Map<string, string> | undefined {
  const bank = scenario.files.setup.files.audioBank;
  if (!folder.songs || bank === undefined) return undefined;
  const out = new Map<string, string>();
  for (const clip of scenario.files.audioBank?.clips ?? []) {
    const url = folder.songs.get(dirOf(bank) + clip.file);
    if (url !== undefined) out.set(clip.id, url);
  }
  return out;
}

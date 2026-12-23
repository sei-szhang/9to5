import type { Volumes } from "../../game";
import type { WorldPackage } from "../../workweek";
import type { WorldFolder } from "../worlds";
import { bankClips, playVoice, stopVoice } from "../voice-preview";

/** The greetings of character select (SCR-1211): picking a character plays their voice. */
export function characterVoices(
  folder: WorldFolder,
  pkg: WorldPackage,
  volumes: () => Volumes,
): { readonly hear: (characterId: string) => void; readonly dispose: () => void } {
  const path = pkg.library?.audioBank;
  const own = bankClips(path, path === undefined ? undefined : folder.files.get(path), (p) =>
    folder.assets.get(p),
  );
  return {
    hear: (characterId) => {
      const character = pkg.characters.find((a) => a.id === characterId);
      const { muted, voices } = volumes();
      if (character && !muted) playVoice({ person: character.person, own, volume: voices });
    },
    dispose: stopVoice,
  };
}

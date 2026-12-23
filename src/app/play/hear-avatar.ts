import type { Volumes } from "../../game";
import type { ScenarioPackage } from "../../workweek";
import type { ScenarioFolder } from "../scenarios";
import { bankClips, playVoice, stopVoice } from "../voice-preview";

/** The greetings of character select (SCR-1211): picking an avatar plays their voice. */
export function avatarVoices(
  folder: ScenarioFolder,
  pkg: ScenarioPackage,
  volumes: () => Volumes,
): { readonly hear: (avatarId: string) => void; readonly dispose: () => void } {
  const path = pkg.library?.audioBank;
  const own = bankClips(path, path === undefined ? undefined : folder.files.get(path), (p) =>
    folder.assets.get(p),
  );
  return {
    hear: (avatarId) => {
      const avatar = pkg.avatars.find((a) => a.id === avatarId);
      const { muted, voices } = volumes();
      if (avatar && !muted) playVoice({ person: avatar.person, own, volume: voices });
    },
    dispose: stopVoice,
  };
}

import { SoundPlayer, soundPlan, type Volumes } from "../../game";
import { dirOf, type AudioBank, type ScenarioPackage } from "../../workweek";
import type { ScenarioFolder } from "../scenarios";

/** The clips of a scenario's own, so an avatar with such a voice is heard too. */
function ownClips(folder: ScenarioFolder, pkg: ScenarioPackage): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  const path = pkg.library?.audioBank;
  if (path === undefined) return out;
  const bank = folder.files.get(path) as Partial<AudioBank> | undefined;
  for (const clip of bank?.clips ?? []) {
    const bytes = folder.assets.get(dirOf(path) + clip.file);
    if (bytes) out.set(clip.id, bytes);
  }
  return out;
}

/** The greetings of character select (SCR-1211): picking an avatar plays their voice. */
export function avatarVoices(
  folder: ScenarioFolder,
  pkg: ScenarioPackage,
  volumes: () => Volumes,
): { readonly hear: (avatarId: string) => void; readonly dispose: () => void } {
  const clips = ownClips(folder, pkg);
  const players = new Map<string, SoundPlayer>();
  return {
    hear: (avatarId) => {
      const avatar = pkg.avatars.find((a) => a.id === avatarId);
      if (!avatar) return;
      let player = players.get(avatarId);
      if (!player) {
        const cast = { coworkers: new Map(), player: avatar.person };
        player = new SoundPlayer(soundPlan(undefined, clips, cast), volumes());
        players.set(avatarId, player);
      }
      player.setVolumes(volumes());
      player.unlock();
      player.say();
    },
    dispose: () => {
      for (const player of players.values()) player.dispose();
      players.clear();
    },
  };
}

import { BUILTIN_URLS, songSource, type UiSound, type Volumes } from "../game";

/**
 * One of the interface's sounds outside a run (SCR-2610), at Settings' effects volume. It plays
 * through an audio element, as {@link playVoice} does; a run has its own player.
 */
export function playUiSound(sound: UiSound, volumes: Volumes): void {
  const url = BUILTIN_URLS.get(`game-${sound}`);
  if (url === undefined || volumes.muted || volumes.effects <= 0 || typeof Audio === "undefined")
    return;
  const audio = new Audio(songSource(url));
  audio.volume = volumes.effects;
  // A browser may refuse it; the perk is changed all the same.
  void audio.play().catch(() => undefined);
}

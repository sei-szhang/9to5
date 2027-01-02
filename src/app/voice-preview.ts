import type { PersonSound } from "../core";
import { songSource, soundPlan } from "../game";
import { dirOf, type AudioBank, type SoundLayout } from "../workweek";

/**
 * Hearing a person's greeting outside a run (SCR-1240): in character select and the World
 * Editor. It plays through an audio element, as the editor's sound previews do.
 */
export interface VoiceRequest {
  readonly person: PersonSound & { readonly personId?: string };
  /** The world's own clips by id. */
  readonly own?: ReadonlyMap<string, Uint8Array>;
  /** Its sound layout, for NPCs whose voice is named there. */
  readonly layout?: SoundLayout | undefined;
  /** 0 to 1. */
  readonly volume?: number;
}

/** The clips of an audio bank whose file is there. `file` reads by path in the world. */
export function bankClips(
  path: string | undefined,
  bank: unknown,
  file: (path: string) => Uint8Array | undefined,
): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  if (path === undefined) return out;
  for (const clip of (bank as Partial<AudioBank> | undefined)?.clips ?? []) {
    const bytes = file(dirOf(path) + clip.file);
    if (bytes) out.set(clip.id, bytes);
  }
  return out;
}

/**
 * What to play: the clip's bytes, or its address where it is a file beside the page (the hosted
 * version, SCR-2550). A random voice is picked anew each time.
 */
export function voiceSound(
  request: VoiceRequest,
  random: () => number,
): Uint8Array | string | undefined {
  const { person, own = new Map<string, Uint8Array>(), layout } = request;
  const npcs = new Map(person.personId === undefined ? [] : [[person.personId, person]]);
  const plan = soundPlan(layout, own, { npcs, player: person });
  const id =
    person.personId === undefined
      ? plan.playerVoice(random)
      : plan.voiceOf(person.personId, random);
  return id === undefined ? undefined : (plan.clips.get(id) ?? plan.songOf(id));
}

let playing: { readonly audio: HTMLAudioElement; readonly url: string } | undefined;

/** Stops the voice that plays. */
export function stopVoice(): void {
  playing?.audio.pause();
  if (playing?.url.startsWith("blob:")) URL.revokeObjectURL(playing.url);
  playing = undefined;
}

/** Plays a person's greeting in place of the one that plays. */
export function playVoice(request: VoiceRequest): void {
  stopVoice();
  const sound = voiceSound(request, () => (performance.now() % 997) / 997);
  if (!sound || typeof Audio === "undefined") return;
  const url =
    typeof sound === "string" ? songSource(sound) : URL.createObjectURL(new Blob([sound.slice()]));
  const audio = new Audio(url);
  audio.volume = request.volume ?? 1;
  playing = { audio, url };
  // A browser may refuse sound before the first click; the next click plays it.
  void audio.play().catch(() => undefined);
}

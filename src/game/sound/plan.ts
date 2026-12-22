import { seedFromString } from "../../core";
import type { Scenario, SoundCue, SoundLayout } from "../../workweek";

/**
 * What a scenario sounds like, as far as its files are there (SCR-820): the clips that can play on
 * each floor, for each cue and for each coworker. Missing files are left out, so they stay silent.
 */
export interface SoundPlan {
  readonly clips: ReadonlyMap<string, Uint8Array>;
  /** The music of a floor; undefined plays none. */
  readonly musicOf: (floorId: string) => string | undefined;
  /** The variations of a cue that can play. */
  readonly effects: (cue: SoundCue) => readonly string[];
  /** A coworker's greeting; the same one every time. */
  readonly voiceOf: (personId: string) => string | undefined;
}

/** A plan from a layout and the clips that are there; undefined when nothing could ever play. */
export function soundPlan(
  layout: SoundLayout | undefined,
  clips: ReadonlyMap<string, Uint8Array>,
): SoundPlan | undefined {
  if (!layout || clips.size === 0) return undefined;
  const has = (id: string | undefined): string | undefined =>
    id !== undefined && clips.has(id) ? id : undefined;
  const floors = new Map((layout.music?.floors ?? []).map((f) => [f.floorId, f.clipId]));
  const effects = new Map((layout.effects ?? []).map((e) => [e.cue, e.clipIds]));
  const voices = (layout.greetings?.voices ?? []).filter((id) => clips.has(id));
  const own = new Map((layout.greetings?.people ?? []).map((p) => [p.personId, p.clipId]));
  return {
    clips,
    musicOf: (floorId) => has(floors.get(floorId)) ?? has(layout.music?.default),
    effects: (cue) => (effects.get(cue) ?? []).filter((id) => clips.has(id)),
    voiceOf: (personId) =>
      has(own.get(personId)) ?? voices[seedFromString(personId) % voices.length],
  };
}

/** The sound plan of a loaded scenario. */
export function scenarioSounds(scenario: Scenario | undefined): SoundPlan | undefined {
  return scenario && soundPlan(scenario.files.sounds, scenario.audio);
}

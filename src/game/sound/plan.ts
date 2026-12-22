import { seedFromString } from "../../core";
import { BUILTIN_CLIPS, type Scenario, type SoundCue, type SoundLayout } from "../../workweek";
import { builtinBytes, BUILTIN_URLS } from "./builtin";

/**
 * What a scenario sounds like (SCR-820, SCR-821): the clips that can play on each floor, for each
 * cue and for each coworker. Effects and greetings without a sound of their own use the built-in
 * ones; music plays only where the layout names it.
 */
export interface SoundPlan {
  readonly clips: Pick<ReadonlyMap<string, Uint8Array>, "get">;
  /** The music of a floor; undefined plays none. */
  readonly musicOf: (floorId: string) => string | undefined;
  /** The variations of a cue that can play. */
  readonly effects: (cue: SoundCue) => readonly string[];
  /** A coworker's greeting; the same one every time. */
  readonly voiceOf: (personId: string) => string | undefined;
}

const builtins = (match: (c: (typeof BUILTIN_CLIPS)[number]) => boolean): string[] =>
  BUILTIN_CLIPS.filter(match).map((c) => c.id);

/** A plan from a scenario's layout, if it has one, and the clips whose files it brings. */
export function soundPlan(
  layout: SoundLayout | undefined,
  own: ReadonlyMap<string, Uint8Array>,
): SoundPlan {
  const there = (id: string): boolean => own.has(id) || BUILTIN_URLS.has(id);
  const has = (id: string | undefined): string | undefined =>
    id !== undefined && there(id) ? id : undefined;
  const floors = new Map((layout?.music?.floors ?? []).map((f) => [f.floorId, f.clipId]));
  const effects = new Map((layout?.effects ?? []).map((e) => [e.cue, e.clipIds]));
  const named = (layout?.greetings?.voices ?? []).filter(there);
  const voices = named.length > 0 ? named : builtins((c) => c.kind === "voice").filter(there);
  const people = new Map((layout?.greetings?.people ?? []).map((p) => [p.personId, p.clipId]));
  return {
    clips: { get: (id) => own.get(id) ?? builtinBytes(id) },
    musicOf: (floorId) => has(floors.get(floorId)) ?? has(layout?.music?.default),
    effects: (cue) => {
      const mine = (effects.get(cue) ?? []).filter(there);
      return mine.length > 0 ? mine : builtins((c) => c.cue === cue).filter(there);
    },
    voiceOf: (personId) =>
      has(people.get(personId)) ?? voices[seedFromString(personId) % voices.length],
  };
}

/** The sound plan of a loaded scenario; undefined when only a floor plan is played. */
export function scenarioSounds(scenario: Scenario | undefined): SoundPlan | undefined {
  return scenario && soundPlan(scenario.files.sounds, scenario.audio);
}

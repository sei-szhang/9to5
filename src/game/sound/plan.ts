import { RANDOM_VOICE, seedFromString, type PersonSound } from "../../core";
import {
  BUILTIN_CLIPS,
  voiceSuits,
  type World,
  type SoundCue,
  type SoundLayout,
} from "../../workweek";
import { builtinBytes, BUILTIN_URLS } from "./builtin";
import { isSongUrl } from "./songs";

/**
 * What a world sounds like (SCR-820, SCR-821): the clips that can play on each floor, for each
 * cue and for each colleague. Effects and greetings without a sound of their own use the built-in
 * ones; music plays only where the layout names it.
 */
export interface SoundPlan {
  readonly clips: Pick<ReadonlyMap<string, Uint8Array>, "get">;
  /** Where to download a clip that is not in the page (SCR-1280). */
  readonly songOf: (id: string) => string | undefined;
  /** The downloads this world's music can need, to fetch ahead. */
  readonly songs: readonly string[];
  /** The music of a floor; undefined plays none. */
  readonly musicOf: (floorId: string) => string | undefined;
  /** The variations of a cue that can play. */
  readonly effects: (cue: SoundCue) => readonly string[];
  /**
   * A colleague's greeting (SCR-1210), by their placement id; `random` picks for a random voice.
   * Undefined for anything that is no colleague.
   */
  readonly voiceOf: (id: string, random: () => number) => string | undefined;
  /** The greeting of the character being played. */
  readonly playerVoice: (random: () => number) => string | undefined;
}

/** How a colleague sounds, and who they are in the people bank. */
export interface Speaker extends PersonSound {
  readonly personId?: string | undefined;
}

/** Who speaks in a world. */
export interface Cast {
  /** By placement id. */
  readonly colleagues: ReadonlyMap<string, Speaker>;
  readonly player?: PersonSound | undefined;
}

const builtins = (match: (c: (typeof BUILTIN_CLIPS)[number]) => boolean): string[] =>
  BUILTIN_CLIPS.filter(match).map((c) => c.id);

/**
 * A plan from a world's layout, if it has one, and the clips whose files it brings. Without a
 * `cast`, every id is a colleague of that person id with a random voice.
 */
export function soundPlan(
  layout: SoundLayout | undefined,
  own: ReadonlyMap<string, Uint8Array>,
  cast?: Cast,
  /** The world's own clips that are files beside the page, by clip id. */
  songs: ReadonlyMap<string, string> = new Map(),
): SoundPlan {
  const there = (id: string): boolean => own.has(id) || songs.has(id) || BUILTIN_URLS.has(id);
  const songOf = (id: string): string | undefined => {
    if (own.has(id)) return undefined;
    const url = songs.get(id) ?? BUILTIN_URLS.get(id);
    return url !== undefined && isSongUrl(url) ? url : undefined;
  };
  const has = (id: string | undefined): string | undefined =>
    id !== undefined && there(id) ? id : undefined;
  const floors = new Map((layout?.music?.floors ?? []).map((f) => [f.floorId, f.clipId]));
  const effects = new Map((layout?.effects ?? []).map((e) => [e.cue, e.clipIds]));
  // Voices of the world's own are shared out, one to keep, among colleagues who name none.
  const shared = (layout?.greetings?.voices ?? []).filter((id) => own.has(id));
  const people = new Map((layout?.greetings?.people ?? []).map((p) => [p.personId, p.clipId]));
  const voiceFor = (who: Speaker, random: () => number): string | undefined => {
    const { voice, gender, personId } = who;
    // A voice that is gone, retired or with its file removed, counts as a random one.
    if (voice !== undefined && voice !== RANDOM_VOICE && there(voice)) return voice;
    if (voice === undefined && personId !== undefined) {
      const kept = has(people.get(personId)) ?? shared[seedFromString(personId) % shared.length];
      if (kept !== undefined) return kept;
    }
    const suited = builtins((c) => c.kind === "voice" && voiceSuits(c.gender, gender)).filter(
      there,
    );
    // Without the voices' folder (SCR-1212) there is none, and a greeting is text only.
    return suited[Math.floor(random() * suited.length)];
  };
  return {
    clips: { get: (id) => own.get(id) ?? builtinBytes(id) },
    songOf,
    songs: [layout?.music?.default, ...floors.values()].flatMap((id) => {
      const url = id === undefined ? undefined : songOf(id);
      return url === undefined ? [] : [url];
    }),
    musicOf: (floorId) => has(floors.get(floorId)) ?? has(layout?.music?.default),
    effects: (cue) => {
      const mine = (effects.get(cue) ?? []).filter(there);
      return mine.length > 0 ? mine : builtins((c) => c.cue === cue).filter(there);
    },
    voiceOf: (id, random) => {
      const who = cast ? cast.colleagues.get(id) : { personId: id };
      return who && voiceFor(who, random);
    },
    playerVoice: (random) => voiceFor(cast?.player ?? {}, random),
  };
}

function castOf(world: World): Cast {
  const people = new Map(world.files.peopleBank.people.map((p) => [p.id, p]));
  return {
    colleagues: new Map(
      world.files.setup.colleaguePlacements.map((c) => {
        const { gender, voice } = people.get(c.personId)?.person ?? {};
        return [c.id, { personId: c.personId, gender, voice }];
      }),
    ),
    player: world.scenario?.player.person,
  };
}

/** The sound plan of a loaded world; undefined when only a floor plan is played. */
export function worldSounds(world: World | undefined): SoundPlan | undefined {
  return world && soundPlan(world.files.sounds, world.audio, castOf(world), world.songs);
}

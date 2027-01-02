import { Rng } from "../../core";
import type { SoundCue } from "../../workweek";
import type { UiSound } from "./builtin";
import type { SoundPlan } from "./plan";
import { fetchSong } from "./songs";

/** How loud each kind of sound is, 0 to 1, and the switch for all of them. */
export interface Volumes {
  readonly muted: boolean;
  readonly music: number;
  readonly effects: number;
  readonly voices: number;
}

/** Seconds a floor's music takes to fade into the next. */
const FADE_S = 1.5;
/** The shortest time between two plays of one cue. */
export const CUE_GAP_MS = 400;
/** The shortest time between two greetings. */
const GREET_GAP_MS = 2500;
/** The shortest time between two greetings of one NPC to the player (SCR-1211). */
const SELF_GREET_GAP_MS = 1500;
/** The shortest time between two of the player's own. */
const SAY_GAP_MS = 600;

/** The shortest time between two plays of one interface sound. */
export const UI_GAP_MS = 60;

type Bus = "music" | "effects" | "voices";

interface Playing {
  readonly id: string;
  readonly source: AudioBufferSourceNode;
  readonly gain: GainNode;
}

/** What the player needs from the outside, so tests can pass their own. */
export interface SoundHost {
  readonly context: () => AudioContext | undefined;
  readonly now: () => number;
  readonly random: () => number;
}

/** Which variation plays; it decides nothing in the game, so it has a generator of its own. */
const variation = new Rng(1);

const browserHost: SoundHost = {
  context: () => (typeof AudioContext === "undefined" ? undefined : new AudioContext()),
  now: () => performance.now(),
  random: () => variation.next(),
};

/**
 * A browser slow to start its sound leaves every `resume` waiting, and refuses them all when the
 * run ends and the context closes. Sound is never worth an unhandled error (SCR-2321).
 */
function quietly(done: Promise<void> | undefined): void {
  done?.catch(() => undefined);
}

/**
 * Plays a world's sounds through Web Audio. Nothing is created until {@link unlock}, which the
 * first click, tap or key calls: browsers allow no sound before one.
 */
export class SoundPlayer {
  private ctx: AudioContext | undefined;
  private readonly buses = new Map<Bus, GainNode>();
  private readonly buffers = new Map<string, Promise<AudioBuffer | undefined>>();
  private readonly lastPlayed = new Map<string, number>();
  private floor: string | undefined;
  private music: Playing | undefined;
  /** The clip wanted now; a slow decode must not start music that is no longer wanted. */
  private wanted: string | undefined;
  private disposed = false;
  /** What was asked to play, newest last, for tests. */
  readonly played: string[] = [];

  constructor(
    private readonly plan: SoundPlan,
    private volumes: Volumes,
    private readonly host: SoundHost = browserHost,
  ) {}

  /** Starts audio (from a user gesture), and the current floor's music. */
  unlock(): void {
    if (this.disposed) return;
    if (!this.ctx) {
      this.ctx = this.host.context();
      if (!this.ctx) return;
      for (const bus of ["music", "effects", "voices"] as const) {
        const gain = this.ctx.createGain();
        gain.connect(this.ctx.destination);
        this.buses.set(bus, gain);
      }
      this.setVolumes(this.volumes);
      // The hosted version downloads music and effects now, so that nothing waits for them.
      for (const url of new Set([...this.plan.songs, ...this.plan.effectFiles]))
        void fetchSong(url);
      this.startMusic();
    }
    if (this.ctx.state === "suspended") quietly(this.ctx.resume());
  }

  /** Stops the sound while the tab is hidden. */
  setHidden(hidden: boolean): void {
    if (!this.ctx) return;
    quietly(hidden ? this.ctx.suspend() : this.ctx.resume());
  }

  setVolumes(volumes: Volumes): void {
    this.volumes = volumes;
    for (const [bus, gain] of this.buses) gain.gain.value = volumes.muted ? 0 : volumes[bus];
  }

  /** The player is on this floor now: its music fades in. */
  setFloor(floorId: string): void {
    this.floor = floorId;
    this.startMusic();
  }

  /** Plays one of the cue's clips, unless it has just played. */
  cue(cue: SoundCue): void {
    const ids = this.plan.effects(cue);
    const id = ids[Math.floor(this.host.random() * ids.length)];
    if (id !== undefined) this.once(cue, id, "effects", CUE_GAP_MS);
  }

  /** A sound of the game's interface; no world sets its own (SCR-1002). */
  ui(sound: UiSound, rate = 1): void {
    this.once(sound, `game-${sound}`, "effects", UI_GAP_MS, rate);
  }

  /** An NPC greets the player, or the player clicks them (SCR-1211). */
  greet(npcId: string): void {
    const id = this.plan.voiceOf(npcId, this.host.random);
    if (id !== undefined) this.once(`greeting:${npcId}`, id, "voices", SELF_GREET_GAP_MS);
  }

  /** An NPC greets another nearby: one at a time, however many meet. */
  overhear(npcId: string): void {
    const id = this.plan.voiceOf(npcId, this.host.random);
    if (id !== undefined) this.once("overheard", id, "voices", GREET_GAP_MS);
  }

  /** The player's own voice: a chat message, or being picked in character select. */
  say(): void {
    const id = this.plan.playerVoice(this.host.random);
    if (id !== undefined) this.once("you", id, "voices", SAY_GAP_MS);
  }

  dispose(): void {
    this.disposed = true;
    this.music = undefined;
    if (this.ctx) quietly(this.ctx.close());
    this.ctx = undefined;
  }

  private once(key: string, id: string, bus: Bus, gapMs: number, rate = 1): void {
    const now = this.host.now();
    if (now - (this.lastPlayed.get(key) ?? -Infinity) < gapMs) return;
    this.lastPlayed.set(key, now);
    this.played.push(key);
    const ctx = this.ctx;
    const out = this.buses.get(bus);
    if (!ctx || !out || this.volumes.muted || this.volumes[bus] === 0) return;
    void this.buffer(id).then((buffer) => {
      if (!buffer || this.ctx !== ctx) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      if (rate !== 1) source.playbackRate.value = rate;
      source.connect(out);
      source.start();
    });
  }

  private startMusic(): void {
    const id = this.floor === undefined ? undefined : this.plan.musicOf(this.floor);
    if (this.floor !== undefined) this.played.push(`music:${id ?? ""}`);
    const ctx = this.ctx;
    if (!ctx || id === this.wanted) return;
    this.wanted = id;
    this.fadeOut();
    if (id === undefined) return;
    void this.buffer(id).then((buffer) => {
      // A download that failed is tried again at the next change of floor.
      if (!buffer && this.wanted === id && this.plan.songOf(id) !== undefined)
        this.wanted = undefined;
      const bus = this.buses.get("music");
      if (!buffer || !bus || this.ctx !== ctx || this.wanted !== id || this.music?.id === id)
        return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_S);
      source.connect(gain);
      gain.connect(bus);
      source.start();
      this.music = { id, source, gain };
      // A decoded track is large: keep only the one that plays.
      this.buffers.delete(id);
    });
  }

  private fadeOut(): void {
    const old = this.music;
    const ctx = this.ctx;
    if (!old || !ctx) return;
    this.music = undefined;
    old.gain.gain.setValueAtTime(old.gain.gain.value, ctx.currentTime);
    old.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + FADE_S);
    old.source.stop(ctx.currentTime + FADE_S);
  }

  /** A decoded clip; undefined when it cannot be downloaded or the browser cannot play it. */
  private buffer(id: string): Promise<AudioBuffer | undefined> {
    let found = this.buffers.get(id);
    if (!found) {
      const ctx = this.ctx;
      const bytes = this.plan.clips.get(id);
      const song = bytes ? undefined : this.plan.songOf(id);
      // decodeAudioData takes the buffer away, so it gets a copy.
      const decode = (data: Uint8Array | undefined): Promise<AudioBuffer | undefined> =>
        data && ctx
          ? ctx.decodeAudioData(data.slice().buffer).catch(() => undefined)
          : Promise.resolve(undefined);
      found =
        song === undefined || !ctx
          ? decode(bytes)
          : fetchSong(song).then((data) => {
              if (!data) this.buffers.delete(id);
              return decode(data);
            });
      this.buffers.set(id, found);
    }
    return found;
  }
}

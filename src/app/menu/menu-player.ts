import { signal, type ReadonlySignal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import type { Settings } from "../../core";
import { BUILTIN_URLS } from "../../game";
import { BUILTIN_CLIPS, type BuiltinClip } from "../../workweek";
import type { AppServices } from "../composition-root";
import type { Route } from "../router";

/** The game's music tracks, in playlist order. */
export const TRACKS: readonly BuiltinClip[] = BUILTIN_CLIPS.filter(
  (c) => c.kind === "music" && BUILTIN_URLS.has(c.id),
);

/** What the little player shows. */
export interface PlayerState {
  readonly index: number;
  /** False once the person pressed Pause. */
  readonly on: boolean;
  /** True while something else is being listened to: the music waits and its keys are off. */
  readonly held: boolean;
}

/** The part of an audio element the player uses, so tests can pass their own. */
export interface AudioElement {
  src: string;
  volume: number;
  muted: boolean;
  loop: boolean;
  /** Seconds into the track, and its length (NaN until known). */
  readonly currentTime?: number;
  readonly duration?: number;
  onended: ((ev: Event) => unknown) | null;
  play(): Promise<void>;
  pause(): void;
}

/** How the person wants the menu music: from Settings. */
export interface MenuSound {
  readonly volume: number;
  readonly muted: boolean;
  readonly repeat: boolean;
  readonly shuffle: boolean;
}

/**
 * The menus' music: the built-in tracks one after another, or one repeated, or in random
 * order. It plays on every screen but a run; a browser lets it start at the first click, tap or key.
 */
export class MenuPlayer {
  private readonly current = signal<PlayerState>({ index: 0, on: true, held: false });
  private element: AudioElement | undefined;
  private active = false;
  private sound: MenuSound = { volume: 0.5, muted: false, repeat: false, shuffle: false };

  constructor(
    private readonly create: () => AudioElement | undefined,
    private readonly random: () => number,
  ) {}

  get state(): ReadonlySignal<PlayerState> {
    return this.current;
  }

  /** How far the track has played, 0 to 1; 0 while its length is unknown. */
  progress(): number {
    const { currentTime = 0, duration = 0 } = this.element ?? {};
    return duration > 0 && Number.isFinite(duration) ? Math.min(1, currentTime / duration) : 0;
  }

  /**
   * Silences the music until the returned release is called, for the sound preview (SCR-910).
   * Pause and the place in the track are kept.
   */
  hold(): () => void {
    this.holds += 1;
    this.held();
    return () => {
      this.holds -= 1;
      this.held();
    };
  }

  private holds = 0;

  private held(): void {
    this.current.value = { ...this.current.peek(), held: this.holds > 0 };
    this.sync();
  }

  /** Whether the music should be heard now: in a run or not, and how. */
  set(active: boolean, sound: MenuSound): void {
    this.active = active;
    this.sound = sound;
    this.sync();
  }

  toggle(): void {
    this.current.value = { ...this.current.value, on: !this.current.value.on };
    this.sync();
  }

  /** The next or previous track; the next one is random when shuffling. */
  skip(step: 1 | -1): void {
    const n = TRACKS.length;
    if (n === 0) return;
    const { index } = this.current.value;
    const other = 1 + Math.floor(this.random() * (n - 1));
    const move = this.sound.shuffle && step === 1 && n > 1 ? other : step;
    this.current.value = { ...this.current.value, index: (index + move + n) % n, on: true };
    this.element = undefined;
    this.sync();
  }

  /** Starts or stops the element to match what is wanted. */
  sync(): void {
    const { on, held, index } = this.current.peek();
    const play = this.active && on && !held;
    if (!play && !this.element) return;
    const track = TRACKS[index];
    if (!this.element && track) {
      this.stopOld();
      const element = this.create();
      if (!element) return;
      element.src = BUILTIN_URLS.get(track.id) ?? "";
      element.onended = () => {
        this.skip(1);
      };
      this.element = element;
      this.playing = element;
    }
    const element = this.element;
    if (!element) return;
    element.volume = this.sound.volume;
    element.muted = this.sound.muted;
    element.loop = this.sound.repeat;
    if (play) void element.play().catch(() => undefined);
    else element.pause();
  }

  private playing: AudioElement | undefined;

  private stopOld(): void {
    this.playing?.pause();
    this.playing = undefined;
  }
}

/** The one player of the app: the menus show its controls. */
export const menuPlayer = new MenuPlayer(
  () => (typeof Audio === "undefined" ? undefined : new Audio()),
  () => (performance.now() % 997) / 997,
);

/** The menu music as Settings has it. */
export function menuSound(settings: Settings): MenuSound {
  const { audio } = settings;
  return {
    volume: audio.music,
    muted: audio.muted || audio.menu.muted,
    repeat: audio.menu.repeat,
    shuffle: audio.menu.shuffle,
  };
}

/** Plays the menu music everywhere but in a run. */
export function useMenuMusic(services: AppServices, route: Route, param: string | undefined): void {
  const active = !(route === "play" && param !== undefined);
  const sound = menuSound(services.settings.shown.value);
  useEffect(() => {
    menuPlayer.set(active, sound);
  }, [active, sound.volume, sound.muted, sound.repeat, sound.shuffle]);
  useEffect(() => {
    // The first click, tap or key lets the browser play; the player's own buttons act by themselves.
    const start = (e: Event): void => {
      if (e.target instanceof Element && e.target.closest("[data-menu-player]")) return;
      menuPlayer.sync();
    };
    const events = ["click", "keydown", "touchend"] as const;
    for (const name of events) window.addEventListener(name, start, { capture: true });
    return () => {
      for (const name of events) window.removeEventListener(name, start, { capture: true });
    };
  }, []);
}

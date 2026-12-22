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
}

/** The part of an audio element the player uses, so tests can pass their own. */
export interface AudioElement {
  src: string;
  volume: number;
  muted: boolean;
  loop: boolean;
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
 * The main menu's music: the built-in tracks one after another, or one repeated, or in random
 * order. It plays on the menu screens; a browser lets it start at the first click, tap or key.
 */
export class MenuPlayer {
  private readonly current = signal<PlayerState>({ index: 0, on: true });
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

  /** Whether the music should be heard now: on a menu screen or not, and how. */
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
    this.current.value = { index: (index + move + n) % n, on: true };
    this.element = undefined;
    this.sync();
  }

  /** Starts or stops the element to match what is wanted. */
  sync(): void {
    const play = this.active && this.current.value.on;
    if (!play && !this.element) return;
    const track = TRACKS[this.current.value.index];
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

/** The one player of the app: the menu shows its controls. */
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

/**
 * Plays the menu music on the menu screens. Not in a run, and not in the Scenario Editor, which
 * previews sounds.
 */
export function useMenuMusic(services: AppServices, route: Route, param: string | undefined): void {
  const active = route !== "plans" && !(route === "play" && param !== undefined);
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

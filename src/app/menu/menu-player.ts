import { signal, type ReadonlySignal } from "@preact/signals";
import { useEffect } from "preact/hooks";
import type { Settings } from "../../core";
import { BUILTIN_URLS, fetchSong, isSongUrl, songSource } from "../../game";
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
  /**
   * True when the music should be heard but is not: the browser blocks sound until the first click
   * or key, or something outside the game paused it (SCR-1320).
   */
  readonly silent: boolean;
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
  onerror?: unknown;
  onplaying?: unknown;
  onpause?: unknown;
  readonly paused?: boolean;
  readonly ended?: boolean;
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
  private readonly current = signal<PlayerState>({
    index: 0,
    on: true,
    held: false,
    silent: false,
  });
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

  /** The Play or Pause key. A silent player shows Play, so there it starts the music. */
  toggle(): void {
    const { on, silent } = this.current.peek();
    this.current.value = { ...this.current.peek(), on: silent || !on, silent: false };
    this.sync();
  }

  /** The next or previous track; the next one is random when shuffling. */
  skip(step: 1 | -1): void {
    const n = TRACKS.length;
    if (n === 0) return;
    const { index } = this.current.value;
    const to = step === 1 ? this.upcoming() : (index - 1 + n) % n;
    this.decided = undefined;
    this.current.value = { ...this.current.value, index: to, on: true };
    this.element = undefined;
    this.sync();
  }

  /** The track after this one, decided once, so that it can be downloaded ahead. */
  private upcoming(): number {
    const n = TRACKS.length;
    const { index } = this.current.peek();
    const { shuffle } = this.sound;
    if (this.decided?.from !== index || this.decided.shuffle !== shuffle) {
      const move = shuffle && n > 1 ? 1 + Math.floor(this.random() * (n - 1)) : 1;
      this.decided = { from: index, shuffle, to: (index + move) % n };
    }
    return this.decided.to;
  }

  private decided: { from: number; shuffle: boolean; to: number } | undefined;

  /**
   * Web build (SCR-1280): once a song plays, downloads the next, so there is no wait between them.
   */
  private ahead(): void {
    const { muted, volume, repeat } = this.sound;
    if (muted || volume === 0 || repeat) return;
    const current = BUILTIN_URLS.get(TRACKS[this.current.peek().index]?.id ?? "");
    if (current === undefined || !isSongUrl(current)) return;
    const url = BUILTIN_URLS.get(TRACKS[this.upcoming()]?.id ?? "");
    if (url !== undefined) void fetchSong(url);
  }

  /** Songs in a row that could not be loaded; after all of them, the player stops trying. */
  private failures = 0;

  /** A song that cannot be loaded is passed over. */
  private failed(element: AudioElement): void {
    const { on, held } = this.current.peek();
    if (element !== this.element || !this.active || !on || held) return;
    this.failures += 1;
    if (this.failures < TRACKS.length) this.skip(1);
    else {
      this.element = undefined; // the next click tries again
      this.hush(true);
    }
  }

  /** Notes whether the element that should be heard is. */
  private hush(silent: boolean): void {
    if (this.current.peek().silent !== silent)
      this.current.value = { ...this.current.peek(), silent };
  }

  private wanted(): boolean {
    const { on, held } = this.current.peek();
    return this.active && on && !held;
  }

  /** Follows what the element really does: it can be refused, or paused from outside the game. */
  private follow(element: AudioElement): void {
    element.onplaying = () => {
      if (element === this.element) this.hush(false);
    };
    element.onpause = () => {
      // A track that ends pauses too, just before the next one starts.
      if (element === this.element && element.paused !== false && !element.ended && this.wanted())
        this.hush(true);
    };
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
      element.src = songSource(BUILTIN_URLS.get(track.id) ?? "");
      element.onended = () => {
        this.skip(1);
      };
      this.follow(element);
      element.onerror = () => {
        this.failed(element);
      };
      this.element = element;
      this.playing = element;
    }
    const element = this.element;
    if (!element) return;
    element.volume = this.sound.volume;
    element.muted = this.sound.muted;
    element.loop = this.sound.repeat;
    if (play)
      void element.play().then(
        () => {
          this.failures = 0;
          this.hush(false);
          this.ahead();
        },
        () => {
          // Not for a play() that a later pause or track change cut off.
          if (element === this.element && element.paused !== false && this.wanted())
            this.hush(true);
        },
      );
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
      if (e.target instanceof Element && e.target.closest("[data-menu-player] button")) return;
      menuPlayer.sync();
    };
    const events = ["click", "keydown", "touchend"] as const;
    for (const name of events) window.addEventListener(name, start, { capture: true });
    return () => {
      for (const name of events) window.removeEventListener(name, start, { capture: true });
    };
  }, []);
}

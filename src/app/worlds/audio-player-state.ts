/**
 * The state of the World Editor's audio player (SCR-2150): one audio element, what it plays and
 * what comes next.
 */
import { useEffect, useRef, useState } from "preact/hooks";
import { songSource } from "../../game";
import { neighbour, type Sound, type Track } from "./audio-library";

/** What an audio element plays for a sound, and how to let it go. */
export function audioSource(file: string, sound: Sound): { src: string; free: () => void } {
  if (typeof sound === "string") return { src: songSource(sound), free: () => undefined };
  const type = /\.mp3$/i.test(file) ? "audio/mpeg" : /\.m4a$/i.test(file) ? "audio/mp4" : "";
  const url = URL.createObjectURL(new Blob([sound.slice()], type ? { type } : {}));
  return {
    src: url,
    free: () => {
      URL.revokeObjectURL(url);
    },
  };
}

interface Options {
  readonly repeat: boolean;
  readonly shuffle: boolean;
}

/** Picks for shuffle, as the menu player does. */
const random = (): number => (performance.now() % 997) / 997;

/** The audio element and the track it holds. Leaving the tab stops it. */
function useElement() {
  const [track, setTrack] = useState<Track>();
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(0);
  const [volume, setVolume] = useState({ level: 1, muted: false });
  const element = useRef<HTMLAudioElement | undefined>(undefined);
  const free = useRef<() => void>(() => undefined);

  useEffect(
    () => () => {
      element.current?.pause();
      free.current();
    },
    [],
  );

  const resume = (): void => {
    setPlaying(true);
    void element.current?.play().catch(() => {
      setPlaying(false);
    });
  };
  const pause = (): void => {
    element.current?.pause();
    setPlaying(false);
  };
  const seek = (seconds: number): void => {
    if (element.current) element.current.currentTime = seconds;
    setAt(seconds);
  };
  return {
    track,
    playing,
    at,
    length,
    volume,
    element,
    resume,
    pause,
    seek,
    setPlaying,
    setAt,
    setLength,
    open: (next: Track): void => {
      if (!next.sound) return;
      const audio = (element.current ??= new Audio());
      audio.pause();
      free.current();
      const source = audioSource(next.file, next.sound);
      free.current = source.free;
      audio.src = source.src;
      audio.volume = volume.level;
      audio.muted = volume.muted;
      setTrack(next);
      setAt(0);
      setLength(0);
      resume();
    },
    setVolume: (level: number, muted: boolean): void => {
      if (element.current) {
        element.current.volume = level;
        element.current.muted = muted;
      }
      setVolume({ level, muted });
    },
  };
}

/**
 * One sound at a time. Music goes on to the next track of the list shown; effects and greetings
 * play once.
 */
export function usePlayer(shown: readonly Track[]) {
  const sound = useElement();
  const [options, setOptions] = useState<Options>({ repeat: false, shuffle: false });
  const { track, element } = sound;
  const pick = (): number | undefined => (options.shuffle ? random() : undefined);
  const step = (by: 1 | -1): void => {
    const next = neighbour(shown, track?.key, by, by === 1 ? pick() : undefined);
    if (next) sound.open(next);
  };
  const ended = (): void => {
    if (options.repeat) {
      sound.seek(0);
      sound.resume();
      return;
    }
    const music = shown.filter((t) => t.kind === "music");
    const next = track?.kind === "music" ? neighbour(music, track.key, 1, pick()) : undefined;
    if (next && next.key !== track?.key) sound.open(next);
    else sound.setPlaying(false);
  };

  // The element's events follow what is on screen now.
  useEffect(() => {
    const audio = element.current;
    if (!audio) return;
    audio.ontimeupdate = () => {
      sound.setAt(audio.currentTime);
    };
    audio.onloadedmetadata = () => {
      sound.setLength(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    audio.onended = ended;
  });

  return {
    track,
    playing: sound.playing,
    at: sound.at,
    length: sound.length,
    volume: sound.volume,
    options,
    open: sound.open,
    step,
    seek: sound.seek,
    setVolume: sound.setVolume,
    /** Play or pause the chosen sound, or start the first one shown. */
    toggle: (): void => {
      if (sound.playing) sound.pause();
      else if (track) sound.resume();
      else step(1);
    },
    stop: (): void => {
      sound.pause();
      sound.seek(0);
    },
    flip: (key: keyof Options): void => {
      setOptions({ ...options, [key]: !options[key] });
    },
  };
}

/** What the player's parts read and press. */
export type Player = ReturnType<typeof usePlayer>;

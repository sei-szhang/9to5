import type { Gender } from "../core";
import { dirOf } from "./package";
import type { ClipKind, ScenarioFiles, ScenarioProblem, SoundCue } from "./types";

/**
 * Music and sound effects (SCR-820). The audio bank (`lib/audio-bank.json`) lists the clips and
 * the sound layout (`cfg/sounds.json`) says which clip plays where. A clip whose file is not there
 * yet is silent, so a scenario can name its sounds before anyone has made them.
 */
export const AUDIO_FILE = /\.(mp3|ogg|wav|m4a)$/i;

/** The largest audio file, in bytes. */
export const MAX_AUDIO_BYTES = 8_000_000;

const ascii = (bytes: Uint8Array, at: number, text: string): boolean =>
  text.split("").every((c, i) => bytes[at + i] === c.charCodeAt(0));

const MAGIC: Readonly<Record<string, (b: Uint8Array) => boolean>> = {
  mp3: (b) => ascii(b, 0, "ID3") || (b[0] === 0xff && ((b[1] ?? 0) & 0xe0) === 0xe0),
  ogg: (b) => ascii(b, 0, "OggS"),
  wav: (b) => ascii(b, 0, "RIFF") && ascii(b, 8, "WAVE"),
  m4a: (b) => ascii(b, 4, "ftyp"),
};

/** Why the bytes of an audio file cannot be used, or undefined when they can. */
export function audioFileProblem(name: string, bytes: Uint8Array): string | undefined {
  if (bytes.byteLength > MAX_AUDIO_BYTES) return "The sound file is larger than 8 MB.";
  const is = MAGIC[AUDIO_FILE.exec(name)?.[1]?.toLowerCase() ?? ""];
  return is?.(bytes) ? undefined : "The file is not the kind of sound its name says.";
}

/** The bytes of every clip whose file is there and usable, by clip id. */
export function clipBytes(
  files: ScenarioFiles,
  asset: (path: string) => Uint8Array | undefined,
): Map<string, Uint8Array> {
  const out = new Map<string, Uint8Array>();
  const bank = files.setup.files.audioBank;
  if (bank === undefined) return out;
  for (const c of files.audioBank?.clips ?? []) {
    const bytes = asset(dirOf(bank) + c.file);
    if (bytes && audioFileProblem(c.file, bytes) === undefined) out.set(c.id, bytes);
  }
  return out;
}

/** A file that is there must be a sound. A missing one is silent, not a problem. */
export function checkAudio(
  files: ScenarioFiles,
  asset: (path: string) => Uint8Array | undefined,
): ScenarioProblem[] {
  const file = files.setup.files.audioBank;
  if (file === undefined) return [];
  const out: ScenarioProblem[] = [];
  for (const c of files.audioBank?.clips ?? []) {
    const bytes = asset(dirOf(file) + c.file);
    const message = bytes && audioFileProblem(c.file, bytes);
    if (message !== undefined) out.push({ file, id: c.id, message });
  }
  return out;
}

/** A clip that ships with the game, for any sound layout to name (SCR-821). */
export interface BuiltinClip {
  readonly id: string;
  readonly label: string;
  readonly kind: ClipKind;
  /** The file in src/game/sound/builtin. */
  readonly file: string;
  /** The AI that made a music track. */
  readonly credit?: "ChatGPT" | "Gemini" | "Claude" | "ElevenLabs";
  /** Whose greeting a built-in voice is (SCR-1210). */
  readonly gender?: Gender;
  /** The event an effect plays for when the scenario has no sound of its own. */
  readonly cue?: SoundCue;
}

const track = (
  name: string,
  label: string,
  credit: NonNullable<BuiltinClip["credit"]>,
): BuiltinClip => ({
  id: `game-${name}`,
  label,
  kind: "music",
  file: `${name}.mp3`,
  credit,
});
const effect = (name: string, label: string, cue: SoundCue): BuiltinClip => ({
  id: `game-${name}`,
  label,
  kind: "effect",
  file: `sfx-${name}.mp3`,
  cue,
});
const greeting = (name: string, label: string, gender: Gender = "neutral"): BuiltinClip => ({
  id: `game-${name}`,
  label,
  kind: "voice",
  file: `sfx-${name}.mp3`,
  gender,
});
/** A voice made with ElevenLabs: its folder has its own terms, outside the MIT license (SCR-1212). */
const voice = (name: string, label: string, gender: Gender): BuiltinClip => ({
  ...greeting(name, `${label} (elevenlabs.io)`, gender),
  file: `elevenlabs/sfx-${name}.mp3`,
  credit: "ElevenLabs",
});

/** The music, sound effects and greetings every scenario can use. Music is in playlist order. */
export const BUILTIN_CLIPS: readonly BuiltinClip[] = [
  track("clock-in", "Clock In", "ChatGPT"),
  track("first-light", "First Light", "ChatGPT"),
  track("desk-bell-routine", "Desk Bell Routine", "Gemini"),
  track("before-the-first-cup", "Before the First Cup", "Gemini"),
  track("paper-trail", "Paper Trail", "Claude"),
  track("window-seat", "Window Seat", "Claude"),
  track("coffee-before-the-elevator", "Coffee Before the Elevator", "ChatGPT"),
  track("the-door-ajar", "The Door Ajar", "ChatGPT"),
  track("ink-and-morning-light", "Ink and Morning Light", "Gemini"),
  track("arrival-at-desk-four", "Arrival at Desk Four", "Gemini"),
  effect("door", "Door opens", "door"),
  effect("door-2", "Door opens, higher", "door"),
  effect("door-locked", "Locked door", "door-locked"),
  effect("stairs", "Stairs", "stairs"),
  effect("elevator", "Elevator", "elevator"),
  effect("mail", "New mail", "mail"),
  effect("task-done", "Task done", "task-done"),
  effect("points", "Points earned", "points"),
  effect("minigame-win", "Game won", "minigame-win"),
  effect("minigame-miss", "Missed", "minigame-miss"),
  effect("meeting-start", "Meeting soon", "meeting-start"),
  greeting("hello-low", "Greeting, low voice"),
  greeting("hello-mid", "Greeting, middle voice"),
  greeting("hello-high", "Greeting, high voice"),
  voice("hello-soft-f", "Soft", "female"),
  voice("hello-flat-f", "Flat", "female"),
  voice("hello-surprise-f", "Surprised", "female"),
  voice("hello-energy-f", "Energetic", "female"),
  voice("hello-rough-m", "Rough", "male"),
  voice("hello-cheery-m", "Cheery", "male"),
  voice("hello-vibrant-m", "Vibrant", "male"),
  voice("hello-profound-m", "Profound", "male"),
];

/**
 * Whether a person of this gender may have this voice (SCR-1210): a neutral person any, others
 * their gender's. A scenario's own clip has no gender and suits anyone.
 */
export function voiceSuits(voice: Gender | undefined, person: Gender | undefined): boolean {
  return person === undefined || person === "neutral" || voice === undefined || voice === person;
}

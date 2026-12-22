import { dirOf } from "./package";
import type { ScenarioFiles, ScenarioProblem } from "./types";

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

import { type AudioClip, type SoundLayout, type WorldFiles } from "../types";
import { BUILTIN_CLIPS, RETIRED_VOICES, voiceSuits } from "../audio";
import { RANDOM_VOICE, type Gender } from "../../core";
import { duplicates, type Out, type PlanIndex } from "./shared";

type ClipCheck = (id: string, kind: AudioClip["kind"]) => void;

function checkMusic(layout: SoundLayout, plan: PlanIndex, file: string, clip: ClipCheck, out: Out) {
  const floors = layout.music?.floors ?? [];
  duplicates(
    file,
    floors.map((x) => x.floorId),
    "floor",
    out,
  );
  for (const x of floors) {
    if (!plan.floors.has(x.floorId))
      out.push({ file, id: x.floorId, message: `Unknown floor "${x.floorId}".` });
    clip(x.clipId, "music");
  }
  if (layout.music?.default !== undefined) clip(layout.music.default, "music");
}

function checkVoices(f: WorldFiles, layout: SoundLayout, file: string, clip: ClipCheck, out: Out) {
  for (const id of layout.greetings?.voices ?? []) clip(id, "voice");
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  for (const p of layout.greetings?.people ?? []) {
    if (!people.has(p.personId))
      out.push({ file, id: p.personId, message: `Unknown person "${p.personId}".` });
    clip(p.clipId, "voice");
  }
}

/** Problems of the audio bank. */
export function checkSounds(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const clips = f.audioBank?.clips ?? [];
  duplicates(
    f.setup.files.audioBank ?? "",
    clips.map((c) => c.id),
    "clip",
    out,
  );
  const layout = f.sounds;
  const file = f.setup.files.sounds;
  if (!layout || file === undefined) return;
  if (layout.buildingId !== plan.buildingId) {
    const message = "The sounds' building id differs from the plan's.";
    out.push({ file, id: layout.buildingId, message });
  }
  // A bank clip with a built-in id takes its place.
  const kinds = new Map([...BUILTIN_CLIPS, ...clips].map((c) => [c.id, c.kind]));
  const clip: ClipCheck = (id, kind) => {
    const found = kinds.get(id) ?? (RETIRED_VOICES.includes(id) ? "voice" : undefined);
    if (found === undefined) out.push({ file, id, message: `Unknown clip "${id}".` });
    else if (found !== kind)
      out.push({ file, id, message: `"${id}" is a ${found} clip; a ${kind} clip goes here.` });
  };
  checkMusic(layout, plan, file, clip, out);
  const effects = layout.effects ?? [];
  duplicates(
    file,
    effects.map((e) => e.cue),
    "cue",
    out,
  );
  for (const e of effects) for (const id of e.clipIds) clip(id, "effect");
  checkVoices(f, layout, file, clip, out);
}

/** A person's `voice` names a voice clip that suits their gender (SCR-1210). */
export function checkPersonVoices(f: WorldFiles, out: Out): void {
  const own = f.audioBank?.clips ?? [];
  const clips = new Map<string, { kind: AudioClip["kind"]; gender?: Gender }>(
    [...BUILTIN_CLIPS, ...own].map((c) => [c.id, c]),
  );
  const file = f.setup.files.peopleBank;
  for (const p of f.peopleBank.people) {
    const { voice, gender } = p.person ?? {};
    if (voice === undefined || voice === RANDOM_VOICE) continue;
    if (RETIRED_VOICES.includes(voice) && !clips.has(voice)) continue;
    const clip = clips.get(voice);
    if (clip?.kind !== "voice")
      out.push({ file, id: p.id, message: `"${voice}" is not a voice clip.` });
    else if (!voiceSuits(clip.gender, gender))
      out.push({ file, id: p.id, message: `"${voice}" is not a ${String(gender)} voice.` });
  }
}

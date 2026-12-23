import type { JSX } from "preact";
import { GENDERS, RANDOM_VOICE, type Gender, type PersonSound } from "../../../core";
import { BUILTIN_URLS } from "../../../game";
import { BUILTIN_CLIPS, voiceSuits, type AudioClip, type SoundLayout } from "../../../workweek";
import { bankClips, playVoice } from "../../voice-preview";
import { parseObject } from "./avatar-doc";
import { ChoiceField } from "./fields";

/** What of a scenario's draft says how people sound. */
export interface VoiceSources {
  readonly texts: ReadonlyMap<string, string>;
  readonly formatOf: (name: string) => string | undefined;
  /** The scenario's files that are not text, by path. */
  readonly images?: { readonly files: ReadonlyMap<string, Uint8Array> } | undefined;
}

/** A voice a person can be given. */
interface Voice {
  readonly id: string;
  readonly label: string;
  readonly gender?: Gender | undefined;
}

function documentOf(from: VoiceSources, format: string) {
  const name = [...from.texts.keys()].find((n) => from.formatOf(n) === format);
  return { name, doc: name === undefined ? undefined : parseObject(from.texts.get(name)) };
}

/** The built-in voices that are in this build, and those of the scenario's audio bank. */
function voicesOf(from: VoiceSources): readonly Voice[] {
  const bank = documentOf(from, "9to5-audio-bank").doc;
  const clips = Array.isArray(bank?.clips) ? (bank.clips as Partial<AudioClip>[]) : [];
  return [
    ...BUILTIN_CLIPS.filter((c) => c.kind === "voice" && BUILTIN_URLS.has(c.id)),
    ...clips.flatMap((c) =>
      c.kind === "voice" && c.id !== undefined ? [{ id: c.id, label: c.label ?? c.id }] : [],
    ),
  ];
}

/** Plays the voice a person of this scenario has. */
function play(from: VoiceSources, person: PersonSound & { readonly personId?: string }): void {
  const bank = documentOf(from, "9to5-audio-bank");
  playVoice({
    person,
    own: bankClips(bank.name, bank.doc, (p) => from.images?.files.get(p)),
    layout: documentOf(from, "9to5-sound-layout").doc as SoundLayout | undefined,
  });
}

/**
 * Gender and greeting voice (SCR-1210), with a button to hear it (SCR-1240). The voices offered
 * are the gender's; a new gender that does not suit the voice makes it random.
 */
export function VoiceFields(props: {
  readonly sources: VoiceSources;
  readonly person: PersonSound;
  /** For a coworker, whose voice the sound layout may name. */
  readonly personId?: string;
  readonly disabled: boolean;
  readonly onChange: (next: PersonSound) => void;
}): JSX.Element {
  const { person, disabled } = props;
  const gender = person.gender ?? "neutral";
  const all = voicesOf(props.sources);
  // A voice that is gone plays as a random one, so it shows as that.
  const voice = all.find((v) => v.id === person.voice)?.id ?? RANDOM_VOICE;
  return (
    <>
      <h4>Voice</h4>
      <ChoiceField
        label="Gender"
        options={GENDERS}
        value={gender}
        disabled={disabled}
        onChange={(next) => {
          const kept = all.find((v) => v.id === voice);
          const suits = !kept || voiceSuits(kept.gender, next);
          props.onChange({ gender: next, voice: suits ? person.voice : RANDOM_VOICE });
        }}
      />
      <div class="vis-field">
        <label class="vis-field__label" for="vis-voice">
          Greeting
        </label>
        <span class="vis-choices">
          <select
            id="vis-voice"
            value={voice}
            disabled={disabled}
            onChange={(e) => {
              const next = { gender: person.gender, voice: e.currentTarget.value };
              props.onChange(next);
              play(props.sources, next);
            }}
          >
            <option value={RANDOM_VOICE}>Random</option>
            {all
              .filter((v) => voiceSuits(v.gender, gender))
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
          </select>
          <button
            type="button"
            class="ui-button ui-button--small"
            onClick={() => {
              play(props.sources, {
                ...person,
                ...(props.personId === undefined ? {} : { personId: props.personId }),
              });
            }}
          >
            ▶ Play voice
          </button>
        </span>
      </div>
    </>
  );
}

import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { builtinBytes } from "../../game";
import { AUDIO_FILE, audioFileProblem, BUILTIN_CLIPS, dirOf, type AudioClip } from "../../workweek";
import { downloadBytes, downloadText } from "../download";
import { menuPlayer } from "../menu/menu-player";
import { soundPrompts, withSoundList } from "./sound-list";
import { makeZip } from "./zip";

interface Props {
  /** The audio bank's path. */
  readonly bankPath: string;
  /** The scenario's files with their current text, by path. */
  readonly files: ReadonlyMap<string, string>;
  readonly assets: ReadonlyMap<string, Uint8Array>;
  readonly readOnly: boolean;
  readonly onAdd: (path: string, bytes: Uint8Array) => void;
  readonly onChange: (name: string, text: string) => void;
}

interface Bank {
  readonly doc: Record<string, unknown>;
  readonly clips: readonly AudioClip[];
}

function bankOf(text: string | undefined): Bank | undefined {
  try {
    const doc = JSON.parse(text ?? "null") as Record<string, unknown> | null;
    const clips = doc?.clips;
    if (!doc || !Array.isArray(clips)) return undefined;
    return {
      doc,
      clips: clips.filter(
        (c): c is AudioClip =>
          typeof c === "object" && c !== null && typeof (c as AudioClip).file === "string",
      ),
    };
  } catch {
    return undefined;
  }
}

const baseName = (path: string): string =>
  path
    .slice(path.lastIndexOf("/") + 1)
    .replace(AUDIO_FILE, "")
    .toLowerCase();

/** Fills in the sound list: every floor, event and voice gets a clip to make. */
function ListButton(props: Props & { readonly has: boolean }): JSX.Element {
  return (
    <button
      type="button"
      class="ui-button"
      disabled={props.readOnly}
      onClick={() => {
        for (const [name, text] of withSoundList(props.files)) props.onChange(name, text);
      }}
    >
      {props.has ? "Add missing sounds to the list" : "Make the sound list"}
    </button>
  );
}

function start(name: string, bytes: Uint8Array, ended: () => void): () => void {
  const type = /\.mp3$/i.test(name) ? "audio/mpeg" : /\.m4a$/i.test(name) ? "audio/mp4" : "";
  const url = URL.createObjectURL(new Blob([bytes.slice()], type ? { type } : {}));
  const audio = new Audio(url);
  audio.onended = () => {
    URL.revokeObjectURL(url);
    ended();
  };
  void audio.play();
  return () => {
    audio.pause();
    URL.revokeObjectURL(url);
  };
}

/** Which clip is playing: one at a time, stopped by its button or by leaving the tab. */
function usePreviewPlayer() {
  const [playing, setPlaying] = useState<string | undefined>();
  const stop = useRef<() => void>(() => undefined);
  useEffect(
    () => () => {
      stop.current();
    },
    [],
  );
  const toggle = (c: { readonly id: string; readonly file: string }, bytes: Uint8Array): void => {
    stop.current();
    stop.current = () => undefined;
    if (playing === c.id) {
      setPlaying(undefined);
      return;
    }
    setPlaying(c.id);
    stop.current = start(c.file, bytes, () => {
      setPlaying(undefined);
    });
  };
  return { playing, toggle };
}

/**
 * Puts a picked file where `clip` expects it. The clip takes the picked file's type, so a WAV can
 * stand where the list said MP3. Returns words about what happened.
 */
function place(props: Props, clip: AudioClip, name: string, bytes: Uint8Array): string {
  const ext = AUDIO_FILE.exec(name)?.[1]?.toLowerCase();
  if (ext === undefined) return `${name} is not an .mp3, .ogg, .wav or .m4a file.`;
  const file = clip.file.replace(AUDIO_FILE, `.${ext}`);
  const problem = audioFileProblem(file, bytes);
  if (problem !== undefined) return `${name} was not added. ${problem}`;
  props.onAdd(`${dirOf(props.bankPath)}${file}`, bytes);
  const bank = bankOf(props.files.get(props.bankPath));
  if (bank && file !== clip.file) {
    const clips = bank.clips.map((c) => (c.id === clip.id ? { ...c, file } : c));
    props.onChange(props.bankPath, JSON.stringify({ ...bank.doc, clips }, null, 2));
  }
  return `Added ${file}.`;
}

/** Files picked together go to the clips their names match. */
async function placeAll(props: Props, files: FileList): Promise<string> {
  const notes: string[] = [];
  let bankText = props.files.get(props.bankPath);
  const tracked: Props = {
    ...props,
    // Several files can each change the bank, so each sees the others' change.
    onChange: (n, t) => {
      bankText = t;
      props.onChange(n, t);
    },
  };
  for (const file of [...files]) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const clip = bankOf(bankText)?.clips.find((c) => baseName(c.file) === baseName(file.name));
    const now: Props = {
      ...tracked,
      files: new Map(props.files).set(props.bankPath, bankText ?? ""),
    };
    notes.push(
      clip
        ? place(now, clip, file.name, bytes)
        : `No clip is waiting for ${file.name}; use Choose file beside one.`,
    );
  }
  return notes.join(" ");
}

function FilePicker(props: {
  readonly label: string;
  readonly multiple?: boolean;
  readonly disabled: boolean;
  readonly testId: string;
  readonly onFiles: (files: FileList) => Promise<void>;
}): JSX.Element {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        class="ui-button"
        disabled={props.disabled}
        onClick={() => {
          input.current?.click();
        }}
      >
        {props.label}
      </button>
      <input
        ref={input}
        type="file"
        hidden
        multiple={props.multiple}
        accept=".mp3,.ogg,.wav,.m4a"
        data-testid={props.testId}
        onChange={(e) => {
          const el = e.currentTarget;
          if (el.files)
            void props.onFiles(el.files).then(() => {
              el.value = "";
            });
        }}
      />
    </>
  );
}

/** The clips that ship with the game, to hear them (SCR-821). */
function BuiltinSounds({ preview }: { readonly preview: ReturnType<typeof usePreviewPlayer> }) {
  return (
    <>
      <h3>Built in</h3>
      <p class="muted">
        Every scenario can name these. Effects and greetings also play on their own where the
        scenario brings no file.
      </p>
      <ul class="scn-sounds" data-testid="builtin-sounds">
        {BUILTIN_CLIPS.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              class="ui-button"
              aria-label={`${preview.playing === c.id ? "Stop" : "Play"} ${c.label}`}
              onClick={() => {
                const bytes = builtinBytes(c.id);
                if (bytes) preview.toggle(c, bytes);
              }}
            >
              {preview.playing === c.id ? "Stop" : "Play"}
            </button>
            <span>
              <strong>{c.label}</strong>{" "}
              <span class="muted">
                {c.id}
                {c.credit ? `, by ${c.credit}` : ""}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Library → Audio → Preview (SCR-820): every clip, whether its file is there, and Play. */
export function AudioBankPreview(props: Props): JSX.Element {
  const [note, setNote] = useState("");
  const preview = usePreviewPlayer();
  // The menu music waits while the sounds are being listened to (SCR-910).
  useEffect(() => menuPlayer.hold(), []);
  const clips = bankOf(props.files.get(props.bankPath))?.clips ?? [];
  const bytesOf = (c: AudioClip) => props.assets.get(`${dirOf(props.bankPath)}${c.file}`);
  const ready = clips.filter((c) => bytesOf(c)).length;
  return (
    <div data-testid="audio-bank-preview">
      <p class="scn-actions">
        <ListButton {...props} has={clips.length > 0} />
        <FilePicker
          label="Add audio files"
          multiple
          testId="add-audio"
          disabled={props.readOnly || clips.length === 0}
          onFiles={async (files) => {
            setNote(await placeAll(props, files));
          }}
        />
        <span class="muted">
          {ready} of {clips.length} have a file. The rest stay silent.
        </span>
      </p>
      <p class="muted" aria-live="polite">
        {note}
      </p>
      <ul class="scn-sounds">
        {clips.map((c) => {
          const bytes = bytesOf(c);
          return (
            <li key={c.id}>
              <button
                type="button"
                class="ui-button"
                disabled={!bytes}
                aria-label={`${preview.playing === c.id ? "Stop" : "Play"} ${c.label}`}
                onClick={() => {
                  if (bytes) preview.toggle(c, bytes);
                }}
              >
                {preview.playing === c.id ? "Stop" : "Play"}
              </button>
              <span>
                <strong>{c.label}</strong>{" "}
                <span class="muted">
                  {c.file}
                  {c.credit ? `, by ${c.credit}` : ""}{" "}
                  {bytes ? `(${String(Math.ceil(bytes.byteLength / 1024))} KB)` : "(no file yet)"}
                </span>
              </span>
              <FilePicker
                label="Choose file"
                testId={`audio-${c.id}`}
                disabled={props.readOnly}
                onFiles={async (files) => {
                  const file = files[0];
                  if (!file) return;
                  const bytes = new Uint8Array(await file.arrayBuffer());
                  setNote(place(props, c, file.name, bytes));
                }}
              />
            </li>
          );
        })}
      </ul>
      <BuiltinSounds preview={preview} />
    </div>
  );
}

/** Library → Audio → Create from AI (SCR-820): prompts for any audio AI, one per file. */
export function SoundAiPane(props: Props): JSX.Element {
  const [note, setNote] = useState("");
  const clips = bankOf(props.files.get(props.bankPath))?.clips ?? [];
  const text = soundPrompts(props.files);
  return (
    <section class="fp-help">
      <h2>Create the sounds with an AI</h2>
      <p class="muted">
        Effects and greetings are built in, so only the music needs an AI. Make the others too if
        you want this scenario to sound different.
      </p>
      <ol>
        <li>
          <strong>Make the sound list</strong>: a clip for each floor, event and voice.
        </li>
        <li>
          <strong>Copy AI instructions</strong> (or download them) and give them to any AI that
          makes audio.
        </li>
        <li>
          Add the files it makes with <strong>Add audio files</strong> on the Preview tab, then
          save.
        </li>
      </ol>
      <div class="fp-actions">
        <ListButton {...props} has={clips.length > 0} />
        <button
          type="button"
          class="ui-button"
          disabled={clips.length === 0}
          onClick={() => {
            void navigator.clipboard.writeText(text).then(
              () => {
                setNote("Instructions copied.");
              },
              () => {
                downloadText("sound-instructions.txt", text);
                setNote("Copy failed; downloaded sound-instructions.txt instead.");
              },
            );
          }}
        >
          Copy AI instructions
        </button>
        <button
          type="button"
          class="ui-button"
          disabled={clips.length === 0}
          onClick={() => {
            const data = new TextEncoder().encode(text);
            const zip = makeZip([{ path: "SOUNDS.md", data }]);
            downloadBytes("9to5-create-from-ai-audio.zip", zip, "application/zip");
            setNote("Downloaded 9to5-create-from-ai-audio.zip.");
          }}
        >
          Download spec
        </button>
        <span class="muted" aria-live="polite">
          {note}
        </span>
      </div>
      {clips.length > 0 ? <pre class="fp-prompt">{text}</pre> : null}
    </section>
  );
}

import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { builtinBytes, UI_SOUNDS, BUILTIN_URLS, isSongUrl, songSize, songSource } from "../../game";
import { BUILTIN_CLIPS, dirOf, type AudioClip, type ClipKind } from "../../workweek";
import { downloadBytes, downloadText } from "../download";
import { menuPlayer } from "../menu/menu-player";
import { soundPrompts, withFoundSounds } from "./sound-list";
import { formatKB } from "./WorldTable";
import { makeZip } from "./zip";
import { off } from "../../ui";

interface Props {
  /** The audio bank's path. */
  readonly bankPath: string;
  /** The world's files with their current text, by path. */
  readonly files: ReadonlyMap<string, string>;
  readonly assets: ReadonlyMap<string, Uint8Array>;
  readonly readOnly: boolean;
  readonly onChange: (name: string, text: string) => void;
}

/** The clips of an audio bank's text; none when it does not parse. */
function clipsOf(text: string | undefined): readonly AudioClip[] {
  try {
    const clips = (JSON.parse(text ?? "null") as Record<string, unknown> | null)?.clips;
    if (!Array.isArray(clips)) return [];
    return clips.filter(
      (c): c is AudioClip =>
        typeof c === "object" && c !== null && typeof (c as AudioClip).file === "string",
    );
  } catch {
    return [];
  }
}

/** Lists the sounds whose files are in `lib/audio/` and not in the bank yet. */
function ListButton(props: Props): JSX.Element {
  const found = withFoundSounds(props.files, props.assets);
  return (
    <button
      type="button"
      class="ui-button"
      {...off(
        (props.readOnly && "This world cannot be changed. Copy it first.") ||
          (found.size === 0 &&
            "No new sound file was found. Put the files in lib/audio/ and press Refresh."),
      )}
      onClick={() => {
        for (const [name, text] of found) props.onChange(name, text);
      }}
    >
      Add found sounds to the list
    </button>
  );
}

/** A sound to hear: its bytes, or in the web build the URL of a built-in song (SCR-1280). */
type Sound = Uint8Array | string;

function audioOf(name: string, sound: Sound): { audio: HTMLAudioElement; url: string } {
  if (typeof sound === "string") return { audio: new Audio(songSource(sound)), url: "" };
  const bytes = sound;
  const type = /\.mp3$/i.test(name) ? "audio/mpeg" : /\.m4a$/i.test(name) ? "audio/mp4" : "";
  const url = URL.createObjectURL(new Blob([bytes.slice()], type ? { type } : {}));
  return { audio: new Audio(url), url };
}

function start(name: string, bytes: Sound, ended: () => void): () => void {
  const { audio, url } = audioOf(name, bytes);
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
  const toggle = (c: { readonly id: string; readonly file: string }, bytes: Sound): void => {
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

/** A length for a column headed "(s)": 0.4, 12.3, 92.0. */
export function formatLength(seconds: number): string {
  return seconds.toFixed(1);
}

/** How long a clip plays, read from its file; undefined until known. */
function useLength(file: string, bytes: Sound | undefined): number | undefined {
  const [length, setLength] = useState<number>();
  useEffect(() => {
    setLength(undefined);
    if (!bytes) return undefined;
    const { audio, url } = audioOf(file, bytes);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setLength(audio.duration);
    };
    return () => {
      audio.onloadedmetadata = null;
      URL.revokeObjectURL(url);
    };
  }, [file, bytes]);
  return length;
}

/** One sound of a list: Play, what it is, how long and how large, and what else the row offers. */
function ClipRow(props: {
  readonly id: string;
  readonly label: string;
  readonly file: string;
  readonly about: string;
  readonly bytes: Sound | undefined;
  readonly preview: ReturnType<typeof usePreviewPlayer>;
}): JSX.Element {
  const { bytes, preview } = props;
  const length = useLength(props.file, bytes);
  const on = preview.playing === props.id;
  const size = typeof bytes === "string" ? songSize(bytes) : bytes?.byteLength;
  return (
    <tr>
      <td>
        <button
          type="button"
          class="ui-button"
          {...off(!bytes && "The file is missing.")}
          aria-label={`${on ? "Stop" : "Play"} ${props.label}`}
          onClick={() => {
            if (bytes) preview.toggle(props, bytes);
          }}
        >
          {on ? "Stop" : "Play"}
        </button>
      </td>
      <th scope="row">
        <strong>{props.label}</strong> <span class="muted">{props.about}</span>
        {bytes ? null : <span class="scn-detail__missing"> (file missing)</span>}
      </th>
      <td class="scn-num" data-label="Length (s)">
        {bytes ? (length === undefined ? "…" : formatLength(length)) : "–"}
      </td>
      <td class="scn-num" data-label="Size (KB)">
        {size === undefined ? "–" : formatKB(size)}
      </td>
    </tr>
  );
}

/** A table of sounds. */
function ClipTable(props: {
  readonly title: string;
  readonly children: ComponentChildren;
}): JSX.Element {
  return (
    <div class="scn-table-wrap">
      <table class="scn-table scn-sounds" aria-label={props.title}>
        <thead>
          <tr>
            <th scope="col">
              <span class="visually-hidden">Play</span>
            </th>
            <th scope="col">Sound</th>
            <th scope="col" class="scn-num">
              Length (s)
            </th>
            <th scope="col" class="scn-num">
              Size (KB)
            </th>
          </tr>
        </thead>
        <tbody>{props.children}</tbody>
      </table>
    </div>
  );
}

/** Music in one list and everything else in another (SCR-1122). */
const LISTS = [
  ["Music", (kind: ClipKind) => kind === "music"],
  ["Sounds", (kind: ClipKind) => kind !== "music"],
] as const;

/** The game's own sounds for windows, pickups and minigames: fixed, so no layout names them. */
const GAME_SOUNDS = UI_SOUNDS.map((name) => ({
  id: `game-${name}`,
  label: name.replace("-", " ").replace(/^./, (c) => c.toUpperCase()),
  file: `sfx-${name}.mp3`,
}));

function builtinSound(id: string): Sound | undefined {
  const url = BUILTIN_URLS.get(id);
  return url !== undefined && isSongUrl(url) ? url : builtinBytes(id);
}

/** The clips that ship with the game, to hear them (SCR-821). */
function BuiltinSounds({ preview }: { readonly preview: ReturnType<typeof usePreviewPlayer> }) {
  return (
    <>
      <h3>Built in</h3>
      <p class="muted">
        Every world can name these. Effects and greetings also play on their own where the world
        brings no file.
      </p>
      <div data-testid="builtin-sounds">
        {LISTS.map(([title, has]) => (
          <section key={title}>
            <h4>{title}</h4>
            <ClipTable title={title}>
              {BUILTIN_CLIPS.filter((c) => has(c.kind)).map((c) => (
                <ClipRow
                  key={c.id}
                  id={c.id}
                  label={c.label}
                  file={c.file}
                  about={`${c.id}${c.credit ? `, by ${c.credit}` : ""}`}
                  bytes={builtinSound(c.id)}
                  preview={preview}
                />
              ))}
            </ClipTable>
          </section>
        ))}
        <section>
          <h4>Game sounds</h4>
          <p class="muted">Windows, pickups and minigames. A world cannot replace these.</p>
          <ClipTable title="Game sounds">
            {GAME_SOUNDS.map((c) => (
              <ClipRow
                key={c.id}
                {...c}
                about={c.id}
                bytes={builtinBytes(c.id)}
                preview={preview}
              />
            ))}
          </ClipTable>
        </section>
      </div>
    </>
  );
}

/** Library → Audio → Preview (SCR-820): every clip, whether its file is there, and Play. */
export function AudioBankPreview(props: Props): JSX.Element {
  const preview = usePreviewPlayer();
  // The menu music waits while the sounds are being listened to (SCR-910).
  useEffect(() => menuPlayer.hold(), []);
  const clips = clipsOf(props.files.get(props.bankPath));
  const bytesOf = (c: AudioClip) => props.assets.get(`${dirOf(props.bankPath)}${c.file}`);
  const missing = clips.filter((c) => !bytesOf(c)).length;
  const row = (c: AudioClip): JSX.Element => (
    <ClipRow
      key={c.id}
      id={c.id}
      label={c.label}
      file={c.file}
      about={`${c.file}${c.credit ? `, by ${c.credit}` : ""}`}
      bytes={bytesOf(c)}
      preview={preview}
    />
  );
  return (
    <div data-testid="audio-bank-preview">
      <p class="scn-actions">
        <ListButton {...props} />
        {missing > 0 ? (
          <span class="scn-detail__missing">
            {missing === 1 ? "1 file is missing." : `${String(missing)} files are missing.`}
          </span>
        ) : null}
      </p>
      {LISTS.map(([title, has]) => {
        const listed = clips.filter((c) => has(c.kind));
        return listed.length === 0 ? null : (
          <section key={title}>
            <h3>{title}</h3>
            <ClipTable title={title}>{listed.map(row)}</ClipTable>
          </section>
        );
      })}
      <BuiltinSounds preview={preview} />
    </div>
  );
}

/** Library → Audio → Create from AI (SCR-820): prompts for any audio AI, one per file. */
export function SoundAiPane(props: Props): JSX.Element {
  const [note, setNote] = useState("");
  const text = soundPrompts(props.files);
  return (
    <section class="fp-help">
      <h2>Create the sounds with an AI</h2>
      <p class="muted">
        Effects and greetings are built in, so only the music needs an AI. Make the others too if
        you want this world to sound different.
      </p>
      <ol>
        <li>
          <strong>Copy AI instructions</strong> (or download them) and give them to any AI that
          makes audio.
        </li>
        <li>
          Put the files it makes in <code>lib/audio/</code> in the world&apos;s folder, then press{" "}
          <strong>Refresh</strong>.
        </li>
        <li>
          On the Preview tab press <strong>Add found sounds to the list</strong>, then save.
        </li>
      </ol>
      <div class="fp-actions">
        <button
          type="button"
          class="ui-button"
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
      <pre class="fp-prompt">{text}</pre>
    </section>
  );
}

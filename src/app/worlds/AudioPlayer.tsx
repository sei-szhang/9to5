/**
 * Library → Audio → Preview (SCR-820, SCR-2150): a media player. Every sound is listed in one
 * panel and the player's keys are in another.
 */
import { type ComponentChildren, type JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { builtinBytes, BUILTIN_URLS, isSongUrl, songSize, UI_SOUNDS } from "../../game";
import { ICONS } from "../menu/MiniPlayer";
import { menuPlayer } from "../menu/menu-player";
import { off } from "../../ui";
import {
  KINDS,
  libraryOf,
  SHELVES,
  shownTracks,
  type KindFilter,
  type Sound,
  type Track,
} from "./audio-library";
import { audioSource, usePlayer, type Player } from "./audio-player-state";
import { withFoundSounds } from "./sound-list";
import { formatKB } from "./WorldTable";

interface Props {
  /** The audio bank's path. */
  readonly bankPath: string;
  /** The world's files with their current text, by path. */
  readonly files: ReadonlyMap<string, string>;
  readonly assets: ReadonlyMap<string, Uint8Array>;
  readonly readOnly: boolean;
  readonly onChange: (name: string, text: string) => void;
}

/** A length in the list, in seconds: 0.4, 12.3, 92.0. */
export function formatLength(seconds: number): string {
  return seconds.toFixed(1);
}

/** A time on the player: 0:07, 1:32. */
export function formatClock(seconds: number): string {
  const s = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${String(Math.floor(s / 60))}:${String(s % 60).padStart(2, "0")}`;
}

function builtinSound(id: string): Sound | undefined {
  const url = BUILTIN_URLS.get(id);
  return url !== undefined && isSongUrl(url) ? url : builtinBytes(id);
}

/** How long a clip plays, read from its file; undefined until known. */
function useLength(file: string, sound: Sound | undefined): number | undefined {
  const [length, setLength] = useState<number>();
  useEffect(() => {
    setLength(undefined);
    if (!sound) return undefined;
    const { src, free } = audioSource(file, sound);
    const audio = new Audio(src);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration)) setLength(audio.duration);
    };
    return () => {
      audio.onloadedmetadata = null;
      free();
    };
  }, [file, sound]);
  return length;
}

function Icon({ name }: { readonly name: keyof typeof ICONS }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} fill="currentColor" />
    </svg>
  );
}

function Key(props: {
  readonly icon: keyof typeof ICONS;
  readonly label: string;
  readonly main?: boolean;
  readonly pressed?: boolean;
  readonly why?: string | false;
  readonly onClick: () => void;
}): JSX.Element {
  return (
    <button
      type="button"
      class={`ui-button audio-key${props.main ? " ui-button--primary audio-key--main" : ""}`}
      aria-label={props.label}
      title={props.label}
      aria-pressed={props.pressed}
      {...off(props.why ?? false)}
      onClick={props.onClick}
    >
      <Icon name={props.icon} />
    </button>
  );
}

/** What is chosen: its title, maker, where the world plays it, and its file. */
function NowPlaying(props: {
  readonly track: Track | undefined;
  /** False in the Studio, which names no file. */
  readonly files: boolean;
}): JSX.Element {
  const { track } = props;
  if (!track) {
    return (
      <div class="audio-now">
        <strong class="audio-now__title muted">Nothing chosen</strong>
      </div>
    );
  }
  return (
    <div class="audio-now">
      <strong class="audio-now__title">{track.label}</strong>
      {track.world ? <span>{track.world}</span> : null}
      {track.credit ? <span>by {track.credit}</span> : null}
      {track.uses.length > 0 ? <span>Used for: {track.uses.join("; ")}</span> : null}
      {props.files ? (
        <code class="muted">{track.shelf.startsWith("world") ? track.file : track.id}</code>
      ) : null}
    </div>
  );
}

/** Previous, play or pause, stop and next. */
function Transport({ player, empty }: { readonly player: Player; readonly empty: boolean }) {
  const { track, playing } = player;
  const none = empty && !track && "No sound is shown.";
  return (
    <div class="audio-keys">
      <Key
        icon="previous"
        label="Previous sound"
        why={none}
        onClick={() => {
          player.step(-1);
        }}
      />
      <Key
        main
        icon={playing ? "pause" : "play"}
        label={playing ? "Pause" : "Play"}
        why={none}
        onClick={player.toggle}
      />
      <Key icon="stop" label="Stop" why={!track && "Nothing is playing."} onClick={player.stop} />
      <Key
        icon="next"
        label="Next sound"
        why={none}
        onClick={() => {
          player.step(1);
        }}
      />
    </div>
  );
}

/** Repeat, shuffle and the volume. */
function Toggles({ player }: { readonly player: Player }) {
  const { options, volume } = player;
  return (
    <div class="audio-keys">
      <Key
        icon="repeat"
        label="Repeat this sound"
        pressed={options.repeat}
        onClick={() => {
          player.flip("repeat");
        }}
      />
      <Key
        icon="shuffle"
        label="Shuffle"
        pressed={options.shuffle}
        onClick={() => {
          player.flip("shuffle");
        }}
      />
      <Key
        icon={volume.muted ? "muted" : "sound"}
        label={volume.muted ? "Unmute" : "Mute"}
        pressed={volume.muted}
        onClick={() => {
          player.setVolume(volume.level, !volume.muted);
        }}
      />
      <input
        type="range"
        class="audio-volume"
        aria-label="Volume"
        min={0}
        max={1}
        step={0.05}
        value={volume.level}
        onInput={(e) => {
          player.setVolume(Number(e.currentTarget.value), false);
        }}
      />
    </div>
  );
}

/** The player's panel: the chosen sound, where it has got to, and the keys. */
export function Deck({
  player,
  empty,
  files = true,
}: {
  readonly player: Player;
  readonly empty: boolean;
  readonly files?: boolean;
}): JSX.Element {
  const { track, at, length } = player;
  return (
    <section class="audio-deck" aria-label="Player">
      <NowPlaying track={track} files={files} />
      <div class="audio-seek">
        <span>{formatClock(at)}</span>
        <input
          type="range"
          aria-label="Position"
          min={0}
          max={length || 1}
          step="any"
          value={at}
          disabled={length === 0}
          onInput={(e) => {
            player.seek(Number(e.currentTarget.value));
          }}
        />
        <span>{formatClock(length)}</span>
      </div>
      <div class="audio-controls">
        <Transport player={player} empty={empty} />
        <Toggles player={player} />
      </div>
    </section>
  );
}

/** What the row shows at its end: how long the clip plays and how big its file is. */
function Measures({ track }: { readonly track: Track }): JSX.Element {
  const { sound } = track;
  const length = useLength(track.file, sound);
  const size = typeof sound === "string" ? songSize(sound) : sound?.byteLength;
  return (
    <span class="audio-row__size muted">
      <span>{sound ? (length === undefined ? "…" : `${formatLength(length)} s`) : "–"}</span>
      <span>{size === undefined ? "–" : `${formatKB(size)} KB`}</span>
    </span>
  );
}

/** One sound of the list; pressing it plays it, or pauses it while it plays. */
export function Row(props: {
  readonly track: Track;
  readonly player: Player;
  /** False in the Studio: measuring a clip would load its file (SCR-2611). */
  readonly measured?: boolean;
  /** A link beside the row. */
  readonly children?: ComponentChildren;
}): JSX.Element {
  const { track, player, measured = true } = props;
  const { sound } = track;
  const chosen = player.track?.key === track.key;
  const on = chosen && player.playing;
  const uses = track.uses.filter((use) => use !== track.label);
  const about = [track.world, track.credit && `by ${track.credit}`, uses.join("; ")].filter(
    Boolean,
  );
  return (
    <li>
      <button
        type="button"
        class="audio-row"
        aria-current={chosen}
        aria-label={`${on ? "Pause" : "Play"} ${track.label}`}
        {...off(!sound && "The file is missing.")}
        onClick={() => {
          if (chosen) player.toggle();
          else player.open(track);
        }}
      >
        <Icon name={on ? "pause" : "play"} />
        <span class="audio-row__name">
          <strong>{track.label}</strong>
          {about.length > 0 ? <span class="muted">{about.join(" · ")}</span> : null}
          {sound ? null : <span class="scn-detail__missing">File missing</span>}
        </span>
        {measured ? <Measures track={track} /> : null}
      </button>
      {props.children}
    </li>
  );
}

/** Lists the sounds whose files are in `lib/audio/` and not in the bank yet. */
function ListButton(props: Props): JSX.Element {
  const found = withFoundSounds(props.files, props.assets);
  return (
    <button
      type="button"
      class="ui-button ui-button--small"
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

/** The sounds of a world's audio bank and of the game, and the player for them. */
export function AudioBankPreview(props: Props): JSX.Element {
  const [kind, setKind] = useState<KindFilter>("all");
  const [search, setSearch] = useState("");
  // The menu music waits while the sounds are being listened to (SCR-910).
  useEffect(() => menuPlayer.hold(), []);
  const tracks = libraryOf({ ...props, builtin: builtinSound, gameSounds: UI_SOUNDS });
  const shown = shownTracks(tracks, kind, search);
  const player = usePlayer(shown);
  const missing = tracks.filter((t) => !t.sound && t.shelf.startsWith("world")).length;
  return (
    <div class="audio-desk" data-testid="audio-bank-preview">
      <section class="audio-library" aria-label="Sounds">
        <div class="audio-tools">
          <div class="audio-kinds" role="group" aria-label="Kind of sound">
            {KINDS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                class="ui-button ui-button--small"
                aria-pressed={kind === id}
                onClick={() => {
                  setKind(id);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            type="search"
            class="audio-search"
            aria-label="Search sounds"
            placeholder="Search"
            value={search}
            onInput={(e) => {
              setSearch(e.currentTarget.value);
            }}
          />
          <ListButton {...props} />
          {missing > 0 ? (
            <span class="scn-detail__missing">
              {missing === 1 ? "1 file is missing." : `${String(missing)} files are missing.`}
            </span>
          ) : null}
        </div>
        {SHELVES.map(([shelf, title]) => {
          const rows = shown.filter((t) => t.shelf === shelf);
          return rows.length === 0 ? null : (
            <section key={shelf}>
              <h3>{title}</h3>
              <ul class="audio-list" aria-label={title}>
                {rows.map((t) => (
                  <Row key={t.key} track={t} player={player} />
                ))}
              </ul>
            </section>
          );
        })}
      </section>
      <Deck player={player} empty={shown.every((t) => !t.sound)} />
    </div>
  );
}

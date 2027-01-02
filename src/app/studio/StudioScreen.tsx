/**
 * The Studio (SCR-2611): every world's music and sounds in one list, with the World Editor's
 * player beside it. A sound file is loaded when it is played.
 */
import type { JSX } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { builtinBytes, BUILTIN_URLS, isSongUrl, UI_SOUNDS } from "../../game";
import { menuPlayer } from "../menu/menu-player";
import { soundsHref } from "../router";
import {
  Deck,
  folderById,
  KINDS,
  Row,
  shownTracks,
  usePlayer,
  useWorlds,
  type KindFilter,
  type Sound,
  type WorldSummary,
} from "../worlds";
import { BUILT_IN, shelvesFrom, studioShelves, type StudioShelf } from "./studio-library";
import "../worlds/worlds.css";
import "./studio.css";

function builtinSound(id: string): Sound | undefined {
  const url = BUILTIN_URLS.get(id);
  return url !== undefined && isSongUrl(url) ? url : builtinBytes(id);
}

/** The shelves of every listed world and of the game. */
function useShelves(rows: readonly WorldSummary[]): StudioShelf[] {
  const key = rows.map((r) => r.id).join("|");
  return useMemo(() => {
    const worlds = rows.flatMap((r) => {
      const folder = folderById(r.id);
      return folder ? [{ id: r.id, name: r.name, folder }] : [];
    });
    return studioShelves(worlds, builtinSound, UI_SOUNDS);
  }, [key]);
}

interface Filter {
  readonly kind: KindFilter;
  /** A world's id, {@link BUILT_IN}, or "" for all. */
  readonly from: string;
  readonly search: string;
}

/** The kind of sound, the world it is from and a search. */
function Tools(props: {
  readonly filter: Filter;
  readonly shelves: readonly StudioShelf[];
  readonly count: number;
  readonly onChange: (next: Filter) => void;
}): JSX.Element {
  const { filter, onChange } = props;
  return (
    <div class="audio-tools">
      <div class="audio-kinds" role="group" aria-label="Kind of sound">
        {KINDS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            class="ui-button ui-button--small"
            aria-pressed={filter.kind === id}
            onClick={() => {
              onChange({ ...filter, kind: id });
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <select
        class="studio-from"
        aria-label="World"
        value={filter.from}
        onChange={(e) => {
          onChange({ ...filter, from: e.currentTarget.value });
        }}
      >
        <option value="">All worlds</option>
        {props.shelves.map((s) =>
          s.worldId === undefined ? null : (
            <option key={s.id} value={s.worldId}>
              {s.title}
            </option>
          ),
        )}
        <option value={BUILT_IN}>Built in</option>
      </select>
      <input
        type="search"
        class="audio-search"
        aria-label="Search sounds"
        placeholder="Search"
        value={filter.search}
        onInput={(e) => {
          onChange({ ...filter, search: e.currentTarget.value });
        }}
      />
      <span class="muted studio-count" aria-live="polite">
        {props.count === 1 ? "1 sound" : `${String(props.count)} sounds`}
      </span>
    </div>
  );
}

/** The Studio screen. */
export function StudioScreen(props: { readonly storage: StoragePort }): JSX.Element {
  const rows = useWorlds(props.storage, 0);
  const shelves = useShelves(rows);
  const [filter, setFilter] = useState<Filter>({ kind: "all", from: "", search: "" });
  // The menu music waits while the sounds are being listened to (SCR-910).
  useEffect(() => menuPlayer.hold(), []);
  const listed = shelvesFrom(shelves, filter.from).flatMap((shelf) => {
    const tracks = shownTracks(shelf.tracks, filter.kind, filter.search);
    return tracks.length > 0 ? [{ ...shelf, tracks }] : [];
  });
  const shown = listed.flatMap((s) => s.tracks);
  const player = usePlayer(shown);
  return (
    <div class="screen studio">
      <div class="audio-desk" data-testid="studio">
        <section class="audio-library" aria-label="Sounds">
          <Tools filter={filter} shelves={shelves} count={shown.length} onChange={setFilter} />
          {listed.length === 0 ? <p class="muted">No sound matches.</p> : null}
          {listed.map((shelf) => (
            <Shelf key={shelf.id} shelf={shelf} player={player} rows={rows} />
          ))}
        </section>
        <Deck player={player} files={false} empty={shown.every((t) => !t.sound)} />
      </div>
    </div>
  );
}

/** One heading with its sounds; a world's sounds each link to the world. */
function Shelf(props: {
  readonly shelf: StudioShelf;
  readonly player: ReturnType<typeof usePlayer>;
  readonly rows: readonly WorldSummary[];
}): JSX.Element {
  const { shelf, player } = props;
  const row = props.rows.find((r) => r.id === shelf.worldId);
  const action = row?.source === "user" ? "Edit" : "Inspect";
  return (
    <section>
      <h2 class="studio-shelf">{shelf.title}</h2>
      <ul class="audio-list" aria-label={shelf.title}>
        {shelf.tracks.map((t) => (
          <Row key={t.key} track={t} player={player} measured={false}>
            {row ? (
              <a
                class="ui-button ui-button--small studio-open"
                href={soundsHref(row.id)}
                aria-label={`${action} ${row.name}`}
              >
                {action}
              </a>
            ) : null}
          </Row>
        ))}
      </ul>
    </section>
  );
}

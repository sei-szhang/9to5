import { stationWords } from "../../workweek";
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { DEFAULT_STYLE, styleInForce, type StoragePort, type StyleId } from "../../core";
import { PortraitStyle, type Volumes } from "../../game";
import { epCap, offeredPerks, type PerksConfig } from "../../workweek";
import { off, Segmented, type ModalStore } from "../../ui";
import { hrefFor, playHref } from "../router";
import { maxPpOf, worldCompletion } from "./completion";
import { characterVoices } from "./hear-character";
import { openPerkHelp } from "./PerkHelp";
import { PerkShop, perksConfigOf } from "./PerkShop";
import { pickRandomPlay } from "./random-play";
import { collectionOpener } from "./Collections";
import { characterCards, scenarioCards } from "./scenario-cards";
import { RANDOM, ScenarioSelect } from "./ScenarioSelect";
import { StyleName } from "./StyleName";
import {
  EMPTY_TEXT,
  emptyProgress,
  filterRows,
  folderById,
  loadFolder,
  packageOf,
  perkWaiting,
  earnedEp,
  loadProgress,
  rowBadge,
  worldFilter,
  type WorldBadge,
  type WorldProgress,
  saveProgress,
  totalPlayedMs,
  progressSaved,
  WorldTable,
  useStorageNews,
  SourceFilterButtons,
  useWorlds,
  type WorldSummary,
  settlePool,
  updateProgress,
} from "../worlds";

/** Which columns the lobby's table shows; kept while the page is open (SCR-1770). */
const lobbyDetail = signal<"simple" | "detailed">("simple");

/** Which worlds the table lists, and how much it shows of each. */
function Filters(props: { readonly onFilter: () => void }): JSX.Element {
  return (
    <div class="play-lobby__filters">
      <SourceFilterButtons
        filter={worldFilter.value}
        onChange={(f) => {
          worldFilter.value = f;
          props.onFilter();
        }}
      />
      <Segmented
        name="lobby-columns"
        legend="Table columns"
        value={lobbyDetail.value}
        options={[
          { value: "simple", label: "Simple" },
          { value: "detailed", label: "Detailed" },
        ]}
        onChange={(v: "simple" | "detailed") => {
          lobbyDetail.value = v;
        }}
      />
    </div>
  );
}

/**
 * Play lobby: a table of the worlds under `content/` (test, story and user) and the ones
 * kept in this browser. Shipped ones are read-only (FR-APP-02, SCR-014, SCR-036, SCR-042).
 */
export function PlayLobby({
  storage,
  modals,
  volumes,
  styleChoice,
}: {
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  /** Settings' volumes, for the character voices of character select. */
  readonly volumes: () => Volumes;
  /** The style the player picked in Settings, when they have. */
  readonly styleChoice: () => StyleId | undefined;
}): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const filter = worldFilter.value;
  const all = useWorlds(storage, version);
  const rows = filterRows(all, filter);
  // The list runs from the easiest story world up, so its first is where to begin (SCR-2361).
  const startHere = filterRows(all, "story")[0]?.id;
  const records = useRecords(storage, all);
  const chooseScenario = useScenarioPopup(storage, modals, volumes, styleChoice, setNote);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump, { storage, modals });
  const cells = (row: WorldSummary): JSX.Element => (
    <RowCells row={row} storage={storage} modals={modals} volumes={volumes} />
  );
  const play = (row: WorldSummary): JSX.Element => <PlayButton row={row} onPlay={chooseScenario} />;
  return (
    <div class="screen play-lobby world-list">
      <p class="scn-actions">
        <a class="ui-button" href={hrefFor("plans")}>
          Switch to Editor
        </a>
        <button
          type="button"
          class="ui-button ui-button--go scn-actions__end"
          onClick={() => {
            const pick = pickRandomPlay(rows);
            if (!pick) {
              setNote("Random play picks from the list below, and none of it can be played.");
              return;
            }
            chooseScenario(pick.row, RANDOM);
          }}
        >
          Random play
        </button>
      </p>
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <Filters
        onFilter={() => {
          setNote("");
        }}
      />
      {rows.length === 0 && all.length > 0 ? (
        <p class="muted">{EMPTY_TEXT[filter]}</p>
      ) : (
        <WorldTable
          rows={rows}
          lobby={cells}
          play={play}
          detailed={lobbyDetail.value === "detailed"}
          collected={records}
          onCollection={collectionOpener(storage, modals, styleChoice, setNote)}
          played={new Map([...records].map(([id, p]) => [id, totalPlayedMs(p)]))}
          badge={(row) => (
            <NameMarks row={row} first={row.id === startHere} record={records.get(row.id)} />
          )}
        />
      )}
    </div>
  );
}

/**
 * Opens the scenario popup of a world (SCR-540); starting from it goes to Play. Leaving the
 * lobby closes it.
 */
function useScenarioPopup(
  storage: StoragePort,
  modals: ModalStore,
  volumes: () => Volumes,
  styleChoice: () => StyleId | undefined,
  onNote: (text: string) => void,
): (row: WorldSummary, initial?: string) => void {
  const close = useRef<() => void>(undefined);
  const opening = useRef(false);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      close.current?.();
    };
  }, []);
  const open = (row: WorldSummary, initial?: string): void => {
    const folder = folderById(row.id);
    const pkg = folder ? packageOf(folder) : undefined;
    if (!folder || !pkg || pkg.scenarios.length === 0) {
      opening.current = false;
      location.hash = playHref(row.id);
      return;
    }
    const cards = scenarioCards(pkg, (name) => folder.files.get(name));
    const characters = characterCards(pkg);
    const voices = characterVoices(folder, pkg, volumes);
    void loadProgress(storage, row.id).then(async (progress) => {
      if (!live.current) return;
      await modals.open({
        title: row.name,
        dismissResult: false,
        render: (done) => {
          close.current = () => {
            done(false);
          };
          return (
            <PortraitStyle.Provider value={styleInForce(styleChoice(), pkg.style)}>
              <ScenarioSelect
                perksOf={(scenario) =>
                  offeredPerks(
                    perksConfigOf(pkg, (name) => folder.files.get(name), scenario),
                    stationWords(pkg.startingPoint),
                  )
                }
                cards={cards}
                characters={characters}
                progress={progress}
                maxPp={maxPpOf(row.id)}
                initial={initial ?? cards[0]?.id ?? RANDOM}
                onHear={voices.hear}
                onStart={(id, character) => {
                  done(true);
                  location.hash = playHref(row.id, undefined, id, character);
                }}
              />
            </PortraitStyle.Provider>
          );
        },
      });
      voices.dispose();
      close.current = undefined;
      opening.current = false;
    });
  };
  return (row, initial) => {
    if (opening.current) return;
    opening.current = true;
    // The hosted version downloads the world first: its cards are in files of its own.
    void loadFolder(row.id).then(
      () => {
        if (live.current) open(row, initial);
      },
      (error: unknown) => {
        opening.current = false;
        onNote(error instanceof Error ? error.message : String(error));
      },
    );
  };
}

/**
 * What each world remembers, read from its progress. Rows read later than the first render show
 * no badge or count until theirs is known.
 */
function useRecords(
  storage: StoragePort,
  rows: readonly WorldSummary[],
): ReadonlyMap<string, WorldProgress> {
  const [map, setMap] = useState<ReadonlyMap<string, WorldProgress>>(new Map());
  const key = rows.map((r) => r.id).join("|");
  const saves = progressSaved.value;
  useEffect(() => {
    let live = true;
    void Promise.all(
      rows.map(async (r) => [r.id, await loadProgress(storage, r.id)] as const),
    ).then((pairs) => {
      if (live) setMap(new Map(pairs));
    });
    return () => {
      live = false;
    };
  }, [key, saves]);
  return map;
}

const BADGE_TEXT: Readonly<Record<WorldBadge, { icon: string; label: string; tip: string }>> = {
  new: { icon: "✨", label: "New", tip: "Never played" },
  updated: { icon: "🔄", label: "Updated", tip: "Changed since you last played it" },
};

/** Beside a world's name: Start here!, a story world's style, then New or Updated. */
function NameMarks({
  row,
  first,
  record,
}: {
  readonly row: WorldSummary;
  /** The easiest story world. */
  readonly first: boolean;
  readonly record: WorldProgress | undefined;
}): JSX.Element {
  return (
    <>
      {first ? <span class="scn-badge scn-badge--start">Start here!</span> : null}
      {row.source === "preset" && row.shelf === "story" ? (
        <StyleName style={row.style ?? DEFAULT_STYLE} />
      ) : null}
      <BadgeIcon badge={rowBadge(row, record?.lastPlayed)} loaded={record !== undefined} />
    </>
  );
}

/** The New or Updated mark beside a world's name. */
function BadgeIcon(props: {
  readonly badge: WorldBadge | undefined;
  readonly loaded: boolean;
}): JSX.Element | null {
  if (!props.loaded || !props.badge) return null;
  const b = BADGE_TEXT[props.badge];
  return (
    <span class={`scn-badge scn-badge--${props.badge}`} title={b.tip}>
      <span aria-hidden="true">{b.icon}</span> {b.label}
    </span>
  );
}

/** A row's perks, if it sells any: the pool's limit and the popup that spends it. */
function perksPopup(props: {
  readonly row: WorldSummary;
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  readonly onSaved: (next: WorldProgress) => void;
  readonly volumes: () => Volumes;
}): {
  readonly perks: PerksConfig | undefined;
  readonly cap: number | undefined;
  readonly openPerks: () => void;
} {
  const { row, storage, modals, volumes } = props;
  const folder = folderById(row.id);
  const pkg = folder ? packageOf(folder) : undefined;
  const perks = perksConfigOf(pkg, (name) => folder?.files.get(name));
  const cap = epCap(perks);
  const openPerks = (): void => {
    if (!perks) return;
    void loadProgress(storage, row.id).then((latest) =>
      modals.open({
        title: `Perks · ${row.name}`,
        dismissResult: false,
        render: () => (
          <PerkShop
            volumes={volumes}
            config={perks}
            startingPoint={pkg?.startingPoint}
            progress={settlePool(latest, perks)}
            onHelp={(max) => {
              openPerkHelp(modals, max);
            }}
            onChange={(next) => {
              void saveProgress(storage, row.id, next);
              props.onSaved(next);
            }}
          />
        ),
      }),
    );
  };
  return { perks, cap, openPerks };
}

/** A row's Play button, beside its name; a world with scenarios asks which first. */
function PlayButton(props: {
  readonly row: WorldSummary;
  readonly onPlay: (row: WorldSummary) => void;
}): JSX.Element {
  const { row } = props;
  const play = (e: Event): void => {
    if (row.scenarios.length === 0) return;
    e.preventDefault();
    props.onPlay(row);
  };
  return (
    <td class="scn-table__play">
      <span class="scn-play">
        <a class="ui-button ui-button--go" href={playHref(row.id)} onClick={play}>
          Play
        </a>
      </span>
    </td>
  );
}

/**
 * A row's Completion cell, EP cell (the bank) and Perks cell (round-3 15 and 23, SCR-320).
 * Deleting and editing belong to the Editor.
 */
function RowCells(props: {
  readonly row: WorldSummary;
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  readonly volumes: () => Volumes;
}): JSX.Element {
  const { row, storage, modals, volumes } = props;
  const scenarios = row.scenarios;
  const [progress, setProgress] = useState(emptyProgress());
  useEffect(() => {
    let live = true;
    if (scenarios.length > 0)
      void loadProgress(storage, row.id).then((p) => {
        if (live) setProgress(p);
      });
    return () => {
      live = false;
    };
  }, [row.id, scenarios.length]);
  const { perks, cap, openPerks } = perksPopup({
    row,
    storage,
    modals,
    volumes,
    onSaved: setProgress,
  });
  const done = worldCompletion(maxPpOf(row.id), progress);
  // Read as the Perks popup reads it: gone perks and old prices given back, the pool in its limit.
  const pool = settlePool(progress, perks);
  const waiting = cap !== undefined && perkWaiting(pool, offeredPerks(perks));
  // Perks open once the world has paid any EP (human feedback).
  const locked = earnedEp(pool) < 1 && "Earn some EP by playing!";
  // The saved pool is brought up to date as soon as it is seen, so no removed perk stays in it.
  useEffect(() => {
    if (pool !== progress)
      void updateProgress(storage, row.id, (p) => settlePool(p, perks)).then((r) => {
        setProgress(r.progress);
      });
  }, [row.id, progress]);
  return (
    <>
      <td class="scn-num" data-label="Completion">
        <strong>{done === undefined ? "–" : `${String(done)}%`}</strong>
      </td>
      <td class="scn-ep scn-num" data-label="EP">
        {cap === undefined ? "–" : String(pool.ep)}
      </td>
      <td data-label="Perks">
        {perks ? (
          <button
            type="button"
            class="ui-button"
            aria-label={`Customize perks of ${row.name}`}
            {...off(locked)}
            onClick={openPerks}
          >
            Customize
            {waiting ? (
              <strong class="scn-perk-mark" title="A perk can be enabled">
                !<span class="visually-hidden"> A perk can be enabled</span>
              </strong>
            ) : null}
          </button>
        ) : (
          "–"
        )}
      </td>
    </>
  );
}

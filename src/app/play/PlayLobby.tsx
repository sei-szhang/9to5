import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { Volumes } from "../../game";
import { epCap, offeredPerks, type PerksConfig } from "../../workweek";
import { InfoTip, Segmented, type ModalStore } from "../../ui";
import { hrefFor, playHref } from "../router";
import { characterVoices } from "./hear-character";
import { openPerkHelp } from "./PerkHelp";
import { PerkShop, perksConfigOf } from "./PerkShop";
import { pickRandomPlay } from "./random-play";
import { characterCards, scenarioCards } from "./scenario-cards";
import { RANDOM, ScenarioSelect } from "./ScenarioSelect";
import {
  EMPTY_TEXT,
  emptyProgress,
  filterRows,
  folderById,
  packageOf,
  capEp,
  loadProgress,
  rowBadge,
  worldFilter,
  type WorldBadge,
  type WorldProgress,
  saveProgress,
  WorldTable,
  WorldToolbar,
  useStorageNews,
  SourceFilterButtons,
  useWorlds,
  type WorldSummary,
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
 * Play lobby: a table of the worlds under `content/` (test, themed and user) and the ones
 * kept in this browser. Shipped ones are read-only (FR-APP-02, SCR-014, SCR-036, SCR-042).
 */
export function PlayLobby({
  storage,
  modals,
  volumes,
}: {
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  /** Settings' volumes, for the character voices of character select. */
  readonly volumes: () => Volumes;
}): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const filter = worldFilter.value;
  const all = useWorlds(storage, version);
  const rows = filterRows(all, filter);
  const records = useRecords(storage, all);
  const chooseScenario = useScenarioPopup(storage, modals, volumes);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump, { storage, modals });
  const cells = (row: WorldSummary): JSX.Element => (
    <RowCells row={row} storage={storage} modals={modals} onPlay={chooseScenario} />
  );
  return (
    <div class="screen play-lobby">
      <WorldToolbar onNote={setNote} onChanged={bump}>
        <a class="ui-button" href={hrefFor("plans")}>
          Switch to World Inspector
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
      </WorldToolbar>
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
          detailed={lobbyDetail.value === "detailed"}
          found={new Map([...records].map(([id, p]) => [id, p.found]))}
          badge={(row) => (
            <BadgeIcon
              badge={rowBadge(row, records.get(row.id)?.lastPlayed)}
              loaded={records.has(row.id)}
            />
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
  return (row, initial) => {
    const folder = folderById(row.id);
    const pkg = folder ? packageOf(folder) : undefined;
    if (!folder || !pkg || pkg.scenarios.length === 0) {
      location.hash = playHref(row.id);
      return;
    }
    if (opening.current) return;
    opening.current = true;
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
            <ScenarioSelect
              perksOf={(scenario) =>
                offeredPerks(perksConfigOf(pkg, (name) => folder.files.get(name), scenario))
              }
              cards={cards}
              characters={characters}
              progress={progress}
              initial={initial ?? cards[0]?.id ?? RANDOM}
              onHear={voices.hear}
              onStart={(id, character) => {
                done(true);
                location.hash = playHref(row.id, undefined, id, character);
              }}
            />
          );
        },
      });
      voices.dispose();
      close.current = undefined;
      opening.current = false;
    });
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
  }, [key]);
  return map;
}

const BADGE_TEXT: Readonly<Record<WorldBadge, { icon: string; label: string; tip: string }>> = {
  new: { icon: "✨", label: "New", tip: "Never played" },
  updated: { icon: "🔄", label: "Updated", tip: "Changed since you last played it" },
};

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
}): {
  readonly perks: PerksConfig | undefined;
  readonly cap: number | undefined;
  readonly openPerks: () => void;
} {
  const { row, storage, modals } = props;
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
            config={perks}
            progress={capEp(latest, cap)}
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

/**
 * A row's PP Record cell (best PP), EP cell (the bank), Perks cell and Play cell (Play button; a
 * world with scenarios asks which first) (round-3 15 and 23, SCR-320). Deleting
 * and editing belong to the World Inspector.
 */
function RowCells(props: {
  readonly row: WorldSummary;
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  readonly onPlay: (row: WorldSummary) => void;
}): JSX.Element {
  const { row, storage, modals } = props;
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
  const play = (e: Event): void => {
    if (scenarios.length === 0) return;
    e.preventDefault();
    props.onPlay(row);
  };
  const { perks, cap, openPerks } = perksPopup({ row, storage, modals, onSaved: setProgress });
  return (
    <>
      <td class="scn-record scn-num" data-label="PP Record">
        {scenarios.length > 0 ? <PpRecord scenarios={scenarios} progress={progress} /> : "–"}
      </td>
      <td class="scn-ep scn-num" data-label="EP">
        {scenarios.length > 0 ? String(capEp(progress, cap).ep) : "–"}
      </td>
      <td data-label="Perks">
        {perks ? (
          <button
            type="button"
            class="ui-button"
            aria-label={`Customize perks of ${row.name}`}
            onClick={openPerks}
          >
            Customize
          </button>
        ) : (
          "–"
        )}
      </td>
      <td class="scn-table__play" data-label="Play">
        <span class="scn-play">
          <a class="ui-button ui-button--go" href={playHref(row.id)} onClick={play}>
            Play
          </a>
        </span>
      </td>
    </>
  );
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** An ISO time as the date it was where the player is; undefined when it is not a time. */
function dateOf(iso: string): string | undefined {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? undefined : at.toLocaleDateString("en-CA");
}

/** The best PP of any scenario, with how it was reached behind an info button (SCR-1420). */
function PpRecord(props: {
  readonly scenarios: WorldSummary["scenarios"];
  readonly progress: WorldProgress;
}): JSX.Element {
  const top = props.scenarios
    .flatMap((v) => {
      const score = props.progress.best[v.id];
      return score ? [{ scenario: v, score }] : [];
    })
    .sort((a, b) => b.score.pp - a.score.pp)[0];
  if (!top) return <>–</>;
  const { score, scenario } = top;
  // What an older save did not keep is left out.
  const lines = [
    ["Furthest day", WEEKDAYS[Math.min(score.day, WEEKDAYS.length) - 1]],
    ["Achieved", dateOf(score.at)],
    ["Character", score.character],
    ["Scenario", scenario.name],
  ].flatMap(([label, value]) => (value ? [`${String(label)}: ${value}`] : []));
  return (
    <span class="scn-record__value">
      <strong>{score.pp}</strong>
      <InfoTip label="About this PP record" lines={lines} />
    </span>
  );
}

import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { Volumes } from "../../game";
import { epCap, offeredPerks, type PerksConfig } from "../../workweek";
import { InfoTip, type ModalStore } from "../../ui";
import { hrefFor, playHref } from "../router";
import { avatarVoices } from "./hear-avatar";
import { openPerkHelp } from "./PerkHelp";
import { PerkShop, perksConfigOf } from "./PerkShop";
import { pickRandomPlay } from "./random-play";
import { avatarCards, variantCards } from "./variant-cards";
import { RANDOM, VariantSelect } from "./VariantSelect";
import {
  EMPTY_TEXT,
  emptyProgress,
  filterRows,
  folderById,
  packageOf,
  capEp,
  loadProgress,
  rowBadge,
  scenarioFilter,
  type ScenarioBadge,
  type ScenarioProgress,
  saveProgress,
  ScenarioTable,
  ScenarioToolbar,
  useStorageNews,
  SourceFilterButtons,
  useScenarios,
  type ScenarioSummary,
} from "../scenarios";

/**
 * Play lobby: a table of the scenarios under `content/` (test, premade and user) and the ones
 * kept in this browser. Shipped ones are read-only (FR-APP-02, SCR-014, SCR-036, SCR-042).
 */
export function PlayLobby({
  storage,
  modals,
  volumes,
}: {
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  /** Settings' volumes, for the avatar voices of character select. */
  readonly volumes: () => Volumes;
}): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const filter = scenarioFilter.value;
  const all = useScenarios(storage, version);
  const rows = filterRows(all, filter);
  const records = useRecords(storage, all);
  const chooseVariant = useVariantPopup(storage, modals, volumes);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump, { storage, modals });
  const cells = (row: ScenarioSummary): JSX.Element => (
    <RowCells row={row} storage={storage} modals={modals} onPlay={chooseVariant} />
  );
  return (
    <div class="screen play-lobby">
      <ScenarioToolbar onNote={setNote} onChanged={bump}>
        <button
          type="button"
          class="ui-button ui-button--primary"
          onClick={() => {
            const pick = pickRandomPlay(rows);
            if (!pick) {
              setNote("Random play picks from the list below, and none of it can be played.");
              return;
            }
            chooseVariant(pick.row, RANDOM);
          }}
        >
          Random play
        </button>
        <a class="ui-button" href={hrefFor("plans")}>
          Open the Scenario Inspector
        </a>
      </ScenarioToolbar>
      {note ? (
        <p class="muted" aria-live="polite">
          {note}
        </p>
      ) : null}
      <SourceFilterButtons
        filter={filter}
        onChange={(f) => {
          scenarioFilter.value = f;
          setNote("");
        }}
      />
      {rows.length === 0 && all.length > 0 ? (
        <p class="muted">{EMPTY_TEXT[filter]}</p>
      ) : (
        <ScenarioTable
          rows={rows}
          lobby={cells}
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
 * Opens the variant popup of a scenario (SCR-540); starting from it goes to Play. Leaving the
 * lobby closes it.
 */
function useVariantPopup(
  storage: StoragePort,
  modals: ModalStore,
  volumes: () => Volumes,
): (row: ScenarioSummary, initial?: string) => void {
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
    if (!folder || !pkg || pkg.variants.length === 0) {
      location.hash = playHref(row.id);
      return;
    }
    if (opening.current) return;
    opening.current = true;
    const cards = variantCards(pkg, (name) => folder.files.get(name));
    const avatars = avatarCards(pkg);
    const voices = avatarVoices(folder, pkg, volumes);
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
            <VariantSelect
              perksOf={(variant) =>
                offeredPerks(perksConfigOf(pkg, (name) => folder.files.get(name), variant))
              }
              cards={cards}
              avatars={avatars}
              progress={progress}
              initial={initial ?? cards[0]?.id ?? RANDOM}
              onHear={voices.hear}
              onStart={(id, avatar) => {
                done(true);
                location.hash = playHref(row.id, undefined, id, avatar);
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
 * What each scenario remembers, read from its progress. Rows read later than the first render show
 * no badge or count until theirs is known.
 */
function useRecords(
  storage: StoragePort,
  rows: readonly ScenarioSummary[],
): ReadonlyMap<string, ScenarioProgress> {
  const [map, setMap] = useState<ReadonlyMap<string, ScenarioProgress>>(new Map());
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

const BADGE_TEXT: Readonly<Record<ScenarioBadge, { icon: string; label: string; tip: string }>> = {
  new: { icon: "✨", label: "New", tip: "Never played" },
  updated: { icon: "🔄", label: "Updated", tip: "Changed since you last played it" },
};

/** The New or Updated mark beside a scenario's name. */
function BadgeIcon(props: {
  readonly badge: ScenarioBadge | undefined;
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
  readonly row: ScenarioSummary;
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  readonly onSaved: (next: ScenarioProgress) => void;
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
 * A row's Play cell (Play button; a scenario with variants asks which first), PP Record cell (best
 * PP), EP cell (the bank) and Settings cell (round-3 15 and 23, SCR-320). Deleting
 * and editing belong to the Scenario Inspector.
 */
function RowCells(props: {
  readonly row: ScenarioSummary;
  readonly storage: StoragePort;
  readonly modals: ModalStore;
  readonly onPlay: (row: ScenarioSummary) => void;
}): JSX.Element {
  const { row, storage, modals } = props;
  const variants = row.variants;
  const [progress, setProgress] = useState(emptyProgress());
  useEffect(() => {
    let live = true;
    if (variants.length > 0)
      void loadProgress(storage, row.id).then((p) => {
        if (live) setProgress(p);
      });
    return () => {
      live = false;
    };
  }, [row.id, variants.length]);
  const play = (e: Event): void => {
    if (variants.length === 0) return;
    e.preventDefault();
    props.onPlay(row);
  };
  const { perks, cap, openPerks } = perksPopup({ row, storage, modals, onSaved: setProgress });
  return (
    <>
      <td data-label="Play">
        <span class="scn-play">
          <a class="ui-button ui-button--primary" href={playHref(row.id)} onClick={play}>
            Play
          </a>
        </span>
      </td>
      <td class="scn-record scn-num" data-label="PP Record">
        {variants.length > 0 ? <PpRecord variants={variants} progress={progress} /> : "–"}
      </td>
      <td class="scn-ep scn-num" data-label="EP">
        {variants.length > 0 ? String(capEp(progress, cap).ep) : "–"}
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
    </>
  );
}

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] as const;

/** An ISO time as the date it was where the player is; undefined when it is not a time. */
function dateOf(iso: string): string | undefined {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? undefined : at.toLocaleDateString("en-CA");
}

/** The best PP of any variant, with how it was reached behind an info button (SCR-1420). */
function PpRecord(props: {
  readonly variants: ScenarioSummary["variants"];
  readonly progress: ScenarioProgress;
}): JSX.Element {
  const top = props.variants
    .flatMap((v) => {
      const score = props.progress.best[v.id];
      return score ? [{ variant: v, score }] : [];
    })
    .sort((a, b) => b.score.pp - a.score.pp)[0];
  if (!top) return <>–</>;
  const { score, variant } = top;
  // What an older save did not keep is left out.
  const lines = [
    ["Furthest day", WEEKDAYS[Math.min(score.day, WEEKDAYS.length) - 1]],
    ["Achieved", dateOf(score.at)],
    ["Character", score.character],
    ["Variant", variant.name],
  ].flatMap(([label, value]) => (value ? [`${String(label)}: ${value}`] : []));
  return (
    <span class="scn-record__value">
      <strong>{score.pp}</strong>
      <InfoTip label="About this PP record" lines={lines} />
    </span>
  );
}

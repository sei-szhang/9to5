import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import type { ModalStore } from "../../ui";
import { Tabs } from "../../ui";
import { hrefFor, playHref } from "../router";
import { pickJustPlay } from "./just-play";
import { avatarCards, variantCards } from "./variant-cards";
import { RANDOM, VariantSelect } from "./VariantSelect";
import {
  DEFAULT_FILTER,
  EMPTY_TEXT,
  emptyProgress,
  filterRows,
  folderById,
  packageOf,
  resetEp,
  resetPp,
  isEditable,
  loadProgress,
  rowBadge,
  type SourceFilter,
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
 * Play lobby: a table of the scenarios under `content/` (test, premade and user) and the
 * floor plans saved in this browser. Shipped ones are read-only (FR-APP-02, SCR-014, SCR-036, SCR-042).
 */
export function PlayLobby({
  storage,
  modals,
}: {
  readonly storage: StoragePort;
  readonly modals: ModalStore;
}): JSX.Element {
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  const [filter, setFilter] = useState<SourceFilter>(DEFAULT_FILTER);
  const all = useScenarios(storage, version);
  const rows = filterRows(all, filter);
  const played = useLastPlayed(storage, all);
  const chooseVariant = useVariantPopup(storage, modals);
  const bump = (): void => {
    setVersion((v) => v + 1);
  };
  useStorageNews(setNote, bump);
  const cells = (row: ScenarioSummary): JSX.Element => (
    <RowCells row={row} storage={storage} modals={modals} onPlay={chooseVariant} />
  );
  return (
    <div class="screen play-lobby">
      <p class="screen__lead">
        Pick a scenario to play. Manifest and Library count the elements it has out of all it could
        have, with a green ✓ when it has them all; a scenario with only a blueprint is still
        playable. Play runs the 9-to-5 clock and starts a new day at 5 PM. Built-in scenarios are
        read-only. Your own scenarios go in <code>content/user/&lt;name&gt;/</code>, one folder
        each.
      </p>
      <ScenarioToolbar onNote={setNote} onChanged={bump}>
        <button
          type="button"
          class="ui-button ui-button--primary"
          onClick={() => {
            const pick = pickJustPlay(rows);
            if (!pick) {
              setNote("Just Play picks from the list below, and none of it can be played.");
              return;
            }
            chooseVariant(pick.row, RANDOM);
          }}
        >
          Just Play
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
          setFilter(f);
          setNote("");
        }}
      />
      {rows.length === 0 && all.length > 0 ? (
        <p class="muted">{EMPTY_TEXT[filter]}</p>
      ) : (
        <ScenarioTable
          rows={rows}
          lobby={cells}
          badge={(row) => (
            <BadgeIcon badge={rowBadge(row, played.get(row.id))} loaded={played.has(row.id)} />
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
              cards={cards}
              avatars={avatars}
              progress={progress}
              initial={initial ?? cards[0]?.id ?? RANDOM}
              onStart={(id, avatar) => {
                done(true);
                location.hash = playHref(row.id, undefined, id, avatar);
              }}
            />
          );
        },
      });
      close.current = undefined;
      opening.current = false;
    });
  };
}

/**
 * When each scenario was last played ("" for never), read from its progress. Rows read later than
 * the first render show no badge until their progress is known.
 */
function useLastPlayed(
  storage: StoragePort,
  rows: readonly ScenarioSummary[],
): ReadonlyMap<string, string | undefined> {
  const [map, setMap] = useState<ReadonlyMap<string, string | undefined>>(new Map());
  const key = rows.map((r) => r.id).join("|");
  useEffect(() => {
    let live = true;
    void Promise.all(
      rows.map(async (r) => [r.id, (await loadProgress(storage, r.id)).lastPlayed] as const),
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

/** The date part of an ISO time, as written. */
const dayOf = (iso: string): string => iso.slice(0, 10);

/**
 * A row's Play cell (Play button; a scenario with variants asks which first), Record cell (best
 * PP, furthest day, EP bank) and Settings cell (round-3 15 and 23, SCR-320). Deleting and editing
 * belong to the Scenario Editor.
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
  const openSettings = (): void => {
    void modals.open({
      title: `${row.name} settings`,
      dismissResult: false,
      render: () => (
        <ScenarioSettings
          variants={variants}
          progress={progress}
          onChange={(next) => {
            void saveProgress(storage, row.id, next);
            setProgress(next);
          }}
        />
      ),
    });
  };
  return (
    <>
      <td data-label="Play">
        <span class="scn-play">
          <a class="ui-button ui-button--primary" href={playHref(row.id)} onClick={play}>
            Play
          </a>
          {isEditable(row) ? (
            <a class="ui-button" href={hrefFor("plans", row.id)} aria-label={`Edit ${row.name}`}>
              Edit
            </a>
          ) : null}
        </span>
      </td>
      <td class="scn-record" data-label="Record">
        {variants.length > 0 ? <Record variants={variants} progress={progress} /> : "–"}
      </td>
      <SettingsCell row={row} onOpen={openSettings} />
    </>
  );
}

/** The ⚙ button; a scenario without variants has no settings. */
function SettingsCell(props: {
  readonly row: ScenarioSummary;
  readonly onOpen: () => void;
}): JSX.Element {
  return (
    <td data-label="Settings">
      {props.row.variants.length > 0 ? (
        <button
          type="button"
          class="ui-button"
          aria-label={`Settings of ${props.row.name}`}
          onClick={props.onOpen}
        >
          ⚙
        </button>
      ) : (
        "–"
      )}
    </td>
  );
}

/** The best PP and furthest day of any variant, and the scenario's EP bank. */
function Record(props: {
  readonly variants: ScenarioSummary["variants"];
  readonly progress: ScenarioProgress;
}): JSX.Element {
  const scores = props.variants.flatMap((v) => props.progress.best[v.id] ?? []);
  const best = [...scores].sort((a, b) => b.pp - a.pp)[0];
  const day = Math.max(0, ...scores.map((s) => s.day));
  return (
    <>
      <span>{best ? `Best ${String(best.pp)} PP (${dayOf(best.at)})` : "No best PP yet"}</span>
      {day > 0 ? <span>Furthest day {String(day)}</span> : null}
      <span>EP bank {String(props.progress.ep)}</span>
    </>
  );
}

/**
 * The scenario settings dialog (round-3b 13): Skills (empty for now, EP will buy in-game skills
 * here) and Reset (EP and PP separately, each asking first).
 */
function ScenarioSettings(props: {
  readonly variants: ScenarioSummary["variants"];
  readonly progress: ScenarioProgress;
  readonly onChange: (next: ScenarioProgress) => void;
}): JSX.Element {
  const [progress, setProgress] = useState(props.progress);
  const [tab, setTab] = useState("skills");
  const apply = (next: ScenarioProgress): void => {
    setProgress(next);
    props.onChange(next);
  };
  return (
    <div class="scn-settings">
      <Tabs
        label="Scenario settings"
        selected={tab}
        onSelect={setTab}
        tabs={[
          {
            id: "skills",
            label: "Skills",
            content: (
              <p class="muted">
                Nothing to spend EP on yet. Skills you buy with EP, which change how you play, will
                appear here. You have {String(progress.ep)} EP banked.
              </p>
            ),
          },
          {
            id: "reset",
            label: "Reset",
            content: <ResetTab variants={props.variants} progress={progress} onApply={apply} />,
          },
        ]}
      />
    </div>
  );
}

/** The Reset tab: EP and PP are reset separately, each after a confirmation. */
function ResetTab(props: {
  readonly variants: ScenarioSummary["variants"];
  readonly progress: ScenarioProgress;
  readonly onApply: (next: ScenarioProgress) => void;
}): JSX.Element {
  const { progress } = props;
  const [asking, setAsking] = useState<"ep" | "pp" | undefined>(undefined);
  const best = props.variants
    .map((v) => `${v.name} ${String(progress.best[v.id]?.pp ?? "–")}`)
    .join(", ");
  return (
    <div>
      <p>
        EP in the bank: <strong>{String(progress.ep)}</strong>. Best PP: {best}.
      </p>
      <p>
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            setAsking("ep");
          }}
        >
          Reset EP
        </button>{" "}
        <button
          type="button"
          class="ui-button"
          onClick={() => {
            setAsking("pp");
          }}
        >
          Reset PP
        </button>
      </p>
      {asking ? (
        <p role="alertdialog" aria-label={`Reset ${asking.toUpperCase()}?`}>
          {asking === "ep"
            ? "Reset the EP bank to zero? Every day can then earn its EP again. Best PP stays."
            : "Reset every variant's best PP and furthest day? The EP bank stays."}{" "}
          <button
            type="button"
            class="ui-button ui-button--primary"
            onClick={() => {
              props.onApply(asking === "ep" ? resetEp(progress) : resetPp(progress));
              setAsking(undefined);
            }}
          >
            Yes, reset {asking.toUpperCase()}
          </button>{" "}
          <button
            type="button"
            class="ui-button"
            onClick={() => {
              setAsking(undefined);
            }}
          >
            Cancel
          </button>
        </p>
      ) : null}
    </div>
  );
}

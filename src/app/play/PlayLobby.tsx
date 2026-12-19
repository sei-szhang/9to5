import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { hrefFor, playHref } from "../router";
import { listPlayable, PRESETS, type PlayableBuilding } from "./building-catalog";
import { WORKWEEK_DEMO_ID } from "./workweek-bundle";

/** Play lobby: bundled presets first, then saved buildings (FR-APP-02, SCR-014). */
export function PlayLobby({ storage }: { readonly storage: StoragePort }): JSX.Element {
  const [buildings, setBuildings] = useState<readonly PlayableBuilding[]>(
    PRESETS.map((p) => ({ ...p, source: "preset" as const })),
  );
  const [version, setVersion] = useState(0);
  useEffect(() => {
    void listPlayable(storage).then(setBuildings);
  }, [storage, version]);
  const remove = (id: string): void => {
    void storage.deleteBuilding(id).then(() => {
      setVersion((v) => v + 1);
    });
  };
  const presets = buildings.filter((b) => b.source === "preset");
  const saved = buildings.filter((b) => b.source === "saved");
  return (
    <div class="screen screen--narrow play-lobby">
      <p class="screen__lead">
        Pick a building to walk. Timed runs the 9-to-5 clock and starts a new day at 5 PM; Free Play
        has no clock. The presets are made from the sample floor plans.
      </p>
      <p>
        <a class="ui-button ui-button--primary" href={hrefFor("plans")}>
          Open a floorplan spec…
        </a>
      </p>
      <section class="play-lobby__section">
        <h2 class="play-lobby__heading">Work Week</h2>
        <ul class="play-lobby__list">
          <li>
            <div class="play-lobby__card">
              <span class="play-lobby__name">Work Week Demo</span>
              <span class="play-lobby__floors">1 floor</span>
              <span class="play-lobby__desc">
                A synthetic office with furniture, two coworkers, Inbox tasks, a quiz and Sudoku.
                Starts Monday 9:00 at your desk.
              </span>
              <span class="play-lobby__modes">
                <a class="ui-button ui-button--primary" href={playHref(WORKWEEK_DEMO_ID, "timed")}>
                  Play the week
                </a>
              </span>
            </div>
          </li>
        </ul>
      </section>
      <BuildingList title="Preset offices" items={presets} />
      <h2 class="play-lobby__heading">Your buildings</h2>
      {saved.length > 0 ? (
        <BuildingList items={saved} onDelete={remove} />
      ) : (
        <p class="muted">
          Floorplan specs you save in <a href={hrefFor("plans")}>Floor Plans</a> will appear here.
        </p>
      )}
    </div>
  );
}

function BuildingList(props: {
  readonly title?: string;
  readonly items: readonly PlayableBuilding[];
  readonly onDelete?: (id: string) => void;
}): JSX.Element {
  const [confirming, setConfirming] = useState<string | undefined>();
  return (
    <section class="play-lobby__section">
      {props.title ? <h2 class="play-lobby__heading">{props.title}</h2> : null}
      <ul class="play-lobby__list">
        {props.items.map((b) => (
          <li key={b.id}>
            <div class="play-lobby__card">
              <span class="play-lobby__name">{b.name}</span>
              <span class="play-lobby__floors">
                {b.floors} {b.floors === 1 ? "floor" : "floors"}
              </span>
              <span class="play-lobby__desc">{b.description}</span>
              <span class="play-lobby__modes">
                <a class="ui-button ui-button--primary" href={playHref(b.id, "timed")}>
                  Timed (9to5)
                </a>
                <a class="ui-button" href={playHref(b.id, "free")}>
                  Free Play
                </a>
              </span>
            </div>
            {props.onDelete ? (
              <a
                class="play-lobby__edit"
                href={hrefFor("plans", b.id)}
                aria-label={`Edit ${b.name}`}
              >
                Edit
              </a>
            ) : null}
            {props.onDelete ? (
              <button
                type="button"
                class="play-lobby__delete"
                aria-label={`Delete ${b.name}`}
                onClick={() => {
                  if (confirming === b.id) {
                    setConfirming(undefined);
                    props.onDelete?.(b.id);
                  } else setConfirming(b.id);
                }}
              >
                {confirming === b.id ? "Click again to delete" : "Delete"}
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

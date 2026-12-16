import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { StoragePort } from "../../core";
import { hrefFor } from "../router";
import { listPlayable, PRESETS, type PlayableBuilding } from "./building-catalog";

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
        Pick a building to walk. The presets are made from the sample floor plans and are always
        available.
      </p>
      <BuildingList title="Preset offices" items={presets} />
      <h2 class="play-lobby__heading">Your buildings</h2>
      {saved.length > 0 ? (
        <BuildingList items={saved} onDelete={remove} />
      ) : (
        <p class="muted">
          Buildings you make in the <a href={hrefFor("editor")}>Building Editor</a> will appear
          here.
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
            <a class="play-lobby__card" href={hrefFor("play", b.id)}>
              <span class="play-lobby__name">{b.name}</span>
              <span class="play-lobby__floors">
                {b.floors} {b.floors === 1 ? "floor" : "floors"}
              </span>
              <span class="play-lobby__desc">{b.description}</span>
            </a>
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

import { type AppServices } from "../../composition-root";
import { useEffect, useRef } from "preact/hooks";
import { navGuard } from "../../leave-guard";
import { type JSX } from "preact";
import { type VersionProblem } from "../versions";
import { type WorldSummary } from "../analyze";
import { playHref } from "../../router";
import { kindOf, type Draft } from "./draft";
import { ScopeButtons } from "./tabs";
import { HeaderTools } from "./files";
import { rememberTest } from "../../plans/test-return";
import { off } from "../../../ui";
import { UNSAVED } from "./types";

/** Asks before the page changes or closes while the world has unsaved edits (SCR-054). */
export function useLeaveGuard(services: AppServices, name: string, dirty: boolean): void {
  const state = useRef({ dirty, name });
  state.current = { dirty, name };
  useEffect(() => {
    navGuard.set({
      dirty: () => state.current.dirty,
      confirm: () =>
        services.modals.open<boolean>({
          title: "Unsaved changes",
          dismissResult: false,
          render: (close) => (
            <div class="scn-leave">
              <p>
                {state.current.name} has changes that are not saved. If you leave now they are lost.
              </p>
              <span class="scn-actions">
                <button
                  type="button"
                  class="ui-button ui-button--primary"
                  onClick={() => {
                    close(false);
                  }}
                >
                  Stay and keep editing
                </button>
                <button
                  type="button"
                  class="ui-button"
                  onClick={() => {
                    close(true);
                  }}
                >
                  Leave and discard changes
                </button>
              </span>
            </div>
          ),
        }),
    });
    const warn = (event: BeforeUnloadEvent): void => {
      if (state.current.dirty) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      navGuard.set(undefined);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);
}

/** The broken links that stopped a save (SCR-103), or a save's warnings (SCR-332), one per line. */
export function BrokenLinks({
  problems,
}: {
  readonly problems: readonly string[];
}): JSX.Element | null {
  if (problems.length === 0) return null;
  return (
    <ul class="scn-detail__missing" aria-label="World problems">
      {problems.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  );
}

/** Files whose `format` or `version` does not match the current schemas, with how to fix them. */
export function VersionList({
  problems,
}: {
  readonly problems: readonly VersionProblem[];
}): JSX.Element | null {
  if (problems.length === 0) return null;
  return (
    <ul class="scn-detail__missing" aria-label="Version problems">
      {problems.map((p) => (
        <li key={p.file}>{p.message}</li>
      ))}
    </ul>
  );
}

/** The world viewer's title row and its actions. */
export function ViewerHeader(props: {
  readonly row: WorldSummary;
  readonly d: Draft;
  readonly readOnly: boolean;
  readonly services: AppServices;
  readonly dirty: readonly string[];
}): JSX.Element {
  const { row, d, readOnly, services } = props;
  const dirtyAll = props.dirty;
  return (
    <header class="scn-viewer__head">
      <div>
        <h2 class="scn-detail__title">
          {row.name}
          {dirtyAll.length > 0 ? " *" : ""}
        </h2>
        <span class="muted" data-testid="world-kind">
          {kindOf(row)}
        </span>
      </div>
      <span class="scn-actions">
        <button
          type="button"
          class="ui-button ui-button--go"
          {...off(dirtyAll.length > 0 && UNSAVED)}
          onClick={() => {
            rememberTest({ buildingId: row.id, worldId: row.id });
            location.hash = playHref(row.id);
          }}
        >
          Play
        </button>
        {readOnly ? null : (
          <ScopeButtons
            label="world"
            dirty={dirtyAll.length}
            onSave={() => {
              void d.save(d.allNames);
            }}
            onDiscard={() => {
              d.discard(dirtyAll);
            }}
          />
        )}
        <HeaderTools d={d} services={services} />
      </span>
    </header>
  );
}

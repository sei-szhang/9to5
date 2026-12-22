import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";
import { isKey } from "./keybindings";
import { directory, searchDirectory, type DirectoryPerson } from "./people";
import { isCompactScreen } from "./ui-scale";
import { releaseFocus, useRun } from "./ww-hooks";

/** The People directory (P): a searchable list of everyone in the scenario. */
export function PeoplePanel(props: {
  readonly run: WorkWeekRun;
  readonly people: readonly DirectoryPerson[];
  readonly floorName: (floorId: string) => string;
  readonly onClose: () => void;
}): JSX.Element {
  useRun(props.run);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // On a phone, focus would raise the keyboard over half the list.
    if (!isCompactScreen()) input.current?.focus();
    return releaseFocus;
  }, []);
  const all = directory(props.run, props.people, props.floorName);
  const shown = searchDirectory(all, query);
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="People">
      <div class="computer__screen computer__screen--task ww-panel">
        <div class="computer__bar">
          <span>People</span>
          <button type="button" class="computer__button" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div class="ww-panel__body">
          <input
            ref={input}
            type="search"
            class="ww-people__search"
            aria-label="Search people"
            placeholder="Search name, title, room or task"
            value={query}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
            }}
            onKeyDown={(e) => {
              if (isKey(e, "cancel")) {
                e.stopPropagation();
                props.onClose();
              }
            }}
          />
          {shown.length === 0 ? <p class="computer__note">No one matches.</p> : null}
          <ul class="ww-people">
            {shown.map((p) => (
              <li key={p.id} class="ww-people__row">
                <div>
                  <strong>{p.name}</strong>
                  <div class="ww-people__sub">{p.title}</div>
                  <div class="ww-people__sub ww-person__kind" data-testid="people-type">
                    {p.type ? (
                      <>
                        <span class="ww-person__swatch" style={{ background: p.type.color }} />
                        {p.type.label}
                      </>
                    ) : (
                      "Type: unknown"
                    )}
                  </div>
                </div>
                <div>
                  <div>Room: {p.room ?? "none"}</div>
                  <div class="ww-people__sub">
                    Now: {p.location}
                    {p.walking ? " (walking)" : ""}
                  </div>
                </div>
                <ul class="ww-people__actions">
                  {p.actions.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

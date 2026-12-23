import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  swatchBackground,
  type PersonalityLook,
  type SocialAxis,
  type WorkWeekRun,
} from "../workweek";
import { Button, CloseButton } from "../ui";
import { isKey } from "./keybindings";
import { directory, filterByCapital, searchDirectory, type DirectoryPerson } from "./people";
import { isCompactScreen } from "./ui-scale";
import { releaseFocus, useRun } from "./ww-hooks";

/** A person's personality type, hidden until the player has seen them (SCR-670). */
function PersonType({ type }: { readonly type: PersonalityLook | undefined }): JSX.Element {
  return (
    <div class="ww-people__sub ww-person__kind" data-testid="people-type">
      {type ? (
        <>
          <span class="ww-person__swatch" style={{ background: swatchBackground(type) }} />
          {type.label}
        </>
      ) : (
        "Not met yet"
      )}
    </div>
  );
}

/** Quick filters: everyone, or those whose type stands for one social capital (SCR-872). */
function CapitalFilters(props: {
  readonly chosen: SocialAxis | undefined;
  readonly onChoose: (axis: SocialAxis | undefined) => void;
}): JSX.Element {
  const option = (axis: SocialAxis | undefined): JSX.Element => (
    <button
      key={axis ?? "all"}
      type="button"
      class="ww-people__filter"
      aria-pressed={props.chosen === axis}
      style={axis ? { "--filter-color": SOCIAL_AXIS_INFO[axis].color } : undefined}
      onClick={() => {
        props.onChoose(axis);
      }}
    >
      {axis ? SOCIAL_AXIS_INFO[axis].label : "All"}
    </button>
  );
  return (
    <div class="ww-people__filters" role="group" aria-label="Filter by social capital">
      {[undefined, ...SOCIAL_AXES].map(option)}
    </div>
  );
}

/** People greeter's button: walks to the person, or says what unlocks it (SCR-1300). */
function WalkThere(props: {
  readonly run: WorkWeekRun;
  readonly id: string;
  readonly walkTo: ((id: string) => void) | undefined;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { walkTo } = props;
  const lock = props.run.perkLock("people-greeter");
  if (!walkTo || (!props.run.hasPerk("people-greeter") && lock === undefined)) return null;
  return (
    <span title={lock}>
      <Button
        variant="secondary"
        disabled={lock !== undefined}
        onClick={() => {
          props.onClose();
          walkTo(props.id);
        }}
      >
        Walk there
      </Button>
    </span>
  );
}

/** The People directory (P): a searchable list of everyone in the scenario. */
export function PeoplePanel(props: {
  readonly run: WorkWeekRun;
  readonly people: readonly DirectoryPerson[];
  readonly floorName: (floorId: string) => string;
  readonly walkTo?: (id: string) => void;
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
  const [capital, setCapital] = useState<SocialAxis>();
  const shown = searchDirectory(filterByCapital(all, capital), query);
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="People">
      <div class="computer__screen computer__screen--task ww-panel">
        <div class="computer__bar">
          <span>People</span>
          <CloseButton onClose={props.onClose} />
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
          <CapitalFilters chosen={capital} onChoose={setCapital} />
          {shown.length === 0 ? <p class="computer__note">No one matches.</p> : null}
          <ul class="ww-people">
            {shown.map((p) => (
              <li key={p.id} class="ww-people__row">
                <div>
                  <strong>{p.name}</strong>
                  <div class="ww-people__sub">{p.title}</div>
                  <PersonType type={p.type} />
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
                <WalkThere
                  run={props.run}
                  id={p.id}
                  walkTo={props.walkTo}
                  onClose={props.onClose}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  swatchBackground,
  type PerkId,
  type PersonalityLook,
  type SocialAxis,
  type WorkWeekRun,
} from "../workweek";
import { Button, CloseButton } from "../ui";
import { Character } from "./Character";
import { isKey } from "./keybindings";
import {
  directory,
  filterByCapital,
  searchDirectory,
  type DirectoryEntry,
  type DirectoryPerson,
  type PeopleSource,
} from "./people";
import { isCompactScreen } from "./ui-scale";
import { releaseFocus, useRun, useRunMinute } from "./ww-hooks";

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

/**
 * People Greeter's walk and Networker's teleport, to people the player has met (SCR-1750), or
 * what unlocks them (SCR-1300).
 */
function GoToPerson(props: {
  readonly run: WorkWeekRun;
  readonly id: string;
  readonly met: boolean;
  readonly source: Pick<PeopleSource, "walkTo" | "teleportTo" | "canReach">;
  readonly onClose: () => void;
}): JSX.Element {
  const { run, id, met, source } = props;
  const button = (
    perk: PerkId,
    label: string,
    go: ((id: string) => void) | undefined,
    blocked: () => string | false,
  ): JSX.Element | null => {
    const lock = run.perkLock(perk);
    if (!go || (!run.hasPerk(perk) && lock === undefined)) return null;
    return (
      <span>
        <Button
          variant="secondary"
          why={lock ?? ((!met && `${label} works for people you have met.`) || blocked())}
          ticks={run.teleportWait(perk) > 0}
          onClick={() => {
            props.onClose();
            go(id);
          }}
        >
          {label}
        </Button>
      </span>
    );
  };
  return (
    <div class="ww-people__go">
      {button("people-greeter", "Go here", source.walkTo, () => false)}
      {button("networker", "Teleport", source.teleportTo, () => {
        const wait = Math.ceil(run.teleportWait("networker"));
        if (wait > 0) return `Teleport is ready in ${String(wait)} min.`;
        return source.canReach?.(id) === false && "A lock is in the way.";
      })}
    </div>
  );
}

/** One person of the directory, with what there is to do and how to get to them. */
function PersonRow(props: {
  readonly person: DirectoryEntry;
  readonly run: WorkWeekRun;
  readonly walkTo?: (id: string) => void;
  readonly teleportTo?: (id: string) => void;
  readonly canReach?: (id: string) => boolean;
  readonly onClose: () => void;
}): JSX.Element {
  const p = props.person;
  return (
    <li class="ww-people__row">
      <Character look={p.look} size={40} label={`Portrait of ${p.name}`} />
      <div class="ww-people__info">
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
            <li key={a} class={p.locked.has(a) ? "ww-people__locked" : undefined}>
              {a}
            </li>
          ))}
        </ul>
      </div>
      <GoToPerson run={props.run} id={p.id} met={p.met} source={props} onClose={props.onClose} />
    </li>
  );
}

/** The Directory (R): a searchable list of the people met (SCR-1770). */
export function PeoplePanel(props: {
  readonly run: WorkWeekRun;
  readonly people: readonly DirectoryPerson[];
  readonly floorName: (floorId: string) => string;
  readonly walkTo?: (id: string) => void;
  readonly teleportTo?: (id: string) => void;
  readonly canReach?: (id: string) => boolean;
  readonly onClose: () => void;
}): JSX.Element {
  useRun(props.run);
  useRunMinute(props.run);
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
    <div class="computer" role="dialog" aria-modal="true" aria-label="Directory">
      <div class="computer__screen computer__screen--task ww-panel">
        <div class="computer__bar">
          <span>Directory</span>
          <CloseButton onClose={props.onClose} />
        </div>
        <div class="ww-panel__body">
          <input
            ref={input}
            type="search"
            class="ww-people__search"
            aria-label="Search the directory"
            placeholder="Search name, title or room"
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
          {shown.length === 0 && all.length > 0 ? (
            <p class="computer__note">No one matches.</p>
          ) : null}
          <ul class="ww-people">
            {shown.map((p) => (
              <PersonRow key={p.id} person={p} {...props} />
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

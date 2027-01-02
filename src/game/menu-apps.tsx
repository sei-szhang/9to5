import { COMPUTER_WORDS } from "../workweek";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { BuildingSpec } from "../core";
import type { WorkWeekRun } from "../workweek";
import { AppKeys } from "./AppWindow";
import { CalendarPanel, type TeleportFn } from "./Calendar";
import { CharacterSheet, type PlayerCard } from "./CharacterSheet";
import type { ComputerApp } from "./ComputerScreen";
import { FloorMap } from "./FloorMap";
import type { PlaceOf } from "./InventoryTab";
import { PeoplePanel } from "./PeoplePanel";
import type { PeopleSource } from "./people";
import type { RunStats } from "./run-stats";
import type { GameSession } from "./session";
import { TaskListPanel } from "./tasks/TaskListPanel";
import { TaskPanel } from "./WorkWeekPanels";

/** What the menu's windows need when they are opened from the computer. */
export interface MenuAppDeps {
  readonly run: WorkWeekRun | undefined;
  readonly spec: BuildingSpec;
  readonly session: GameSession | undefined;
  readonly directory: PeopleSource;
  readonly player: PlayerCard;
  /** The image bank's pictures by id, for the inventory. */
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly stats: RunStats;
  readonly placeOf: PlaceOf;
  readonly onTeleport: TeleportFn;
  /** The map sent the player walking: the computer closes. */
  readonly onWalk: () => void;
}

/** One line icon, drawn in the tile's white. */
function Icon({ path }: { readonly path: string }): JSX.Element {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

const ICONS = {
  map: "M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14",
  tasks: "M10 6h10M10 12h10M10 18h10M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17",
  calendar: "M4 6h16v15H4zM4 10h16M8 3v5m8-5v5M8 14h2m4 0h2m-8 4h2",
  people:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-6 9c0-4 2.5-6 6-6s6 2 6 6m1-9.5a3 3 0 0 0 0-6m2 9.8c2 .8 3 2.7 3 5.7",
  me: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9c0-4.5 3.5-7 8-7s8 2.5 8 7",
} as const;

/** The task list, with a picked task opening over it; closing the task returns to the list. */
function TasksApp(props: { readonly run: WorkWeekRun; readonly onClose: () => void }): JSX.Element {
  const [open, setOpen] = useState<string>();
  if (open !== undefined)
    return (
      <TaskPanel
        run={props.run}
        attemptId={open}
        atPlace={false}
        onClose={() => {
          setOpen(undefined);
        }}
      />
    );
  return (
    <AppKeys onClose={props.onClose}>
      <TaskListPanel run={props.run} onClose={props.onClose} onOpen={setOpen} />
    </AppKeys>
  );
}

/**
 * The Menu's windows as apps on the computer's desktop (SCR-1000): the same components and names,
 * so every one can be read without the clock running again.
 */
export function menuApps(d: MenuAppDeps): ComputerApp[] {
  const words = d.run?.words ?? COMPUTER_WORDS;
  const app = (
    id: keyof typeof ICONS,
    color: string,
    window: (back: () => void) => JSX.Element,
  ): ComputerApp => {
    const own = id === "people" ? "directory" : id;
    return {
      id,
      label: words.apps[own],
      color,
      icon: words.icons[own] ?? <Icon path={ICONS[id]} />,
      menu: true,
      window,
    };
  };
  const { run, session } = d;
  return [
    ...(session
      ? [
          app("map", "#2e7d32", (back) => (
            <AppKeys onClose={back}>
              <FloorMap spec={d.spec} session={session} onClose={back} onWalk={d.onWalk} />
            </AppKeys>
          )),
        ]
      : []),
    ...(run
      ? [
          app("tasks", "#b45309", (back) => <TasksApp run={run} onClose={back} />),
          app("calendar", "#c0392b", (back) => (
            <AppKeys onClose={back}>
              <CalendarPanel run={run} onClose={back} onTeleport={d.onTeleport} />
            </AppKeys>
          )),
          app("people", "#00796b", (back) => (
            <AppKeys onClose={back}>
              <PeoplePanel run={run} {...d.directory} onClose={back} />
            </AppKeys>
          )),
        ]
      : []),
    app("me", "#8d5a44", (back) => (
      <AppKeys onClose={back}>
        <CharacterSheet
          player={d.player}
          run={run}
          images={d.images}
          stats={d.stats}
          placeOf={d.placeOf}
          onClose={back}
        />
      </AppKeys>
    )),
  ];
}

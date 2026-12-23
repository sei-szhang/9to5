import type { FunctionComponent, JSX } from "preact";
import { useRef } from "preact/hooks";
import { GAME_SECONDS, type MinigameType } from "../../workweek";
import { CableConnect } from "./cables";
import { CalendarTetris } from "./calendar";
import { Clock, type ClockState } from "./Clock";
import { CopierJam, SpreadsheetSum, SpotTheTypo } from "./puzzles";
import type { GameProps } from "./shared";
import { CoffeeRun, InboxSort, MeetingMemory, StaplerTiming } from "./timed";

/** The screen of each minigame. */
export const VIEWS: { readonly [T in MinigameType]: FunctionComponent<GameProps<T>> } = {
  "inbox-sort": InboxSort,
  "cable-connect": CableConnect,
  "stapler-timing": StaplerTiming,
  "spreadsheet-sum": SpreadsheetSum,
  "meeting-memory": MeetingMemory,
  "copier-jam": CopierJam,
  "coffee-run": CoffeeRun,
  "spot-the-typo": SpotTheTypo,
  "calendar-tetris": CalendarTetris,
};

/** Games whose own screen runs the time. */
const OWN_CLOCK: readonly MinigameType[] = [
  "inbox-sort",
  "stapler-timing",
  "meeting-memory",
  "coffee-run",
];

interface Kept {
  readonly clock?: ClockState;
  readonly board?: unknown;
}

/** A game's screen, under the clock when its level has a time limit (SCR-760). */
export function Board(
  props: Omit<GameProps<MinigameType>, "timeUp"> & { readonly gameType: MinigameType },
): JSX.Element {
  const View = VIEWS[props.gameType] as unknown as FunctionComponent<GameProps<MinigameType>>;
  const seconds = OWN_CLOCK.includes(props.gameType)
    ? undefined
    : (props.level.seconds ?? GAME_SECONDS);
  const kept = useRef<Kept>(seconds === undefined ? {} : ((props.saved as Kept | undefined) ?? {}));
  if (seconds === undefined) return <View {...props} timeUp={false} />;
  const keep = (next: Kept): void => {
    kept.current = next;
    props.save(next);
  };
  return (
    <Clock
      seconds={seconds}
      bonus={props.bonus ?? 0}
      initial={kept.current.clock}
      save={(clock) => {
        keep({ ...kept.current, clock });
      }}
      stopped={props.waiting}
      over={props.over}
    >
      {(timeUp, used) => (
        <View
          {...props}
          timeUp={timeUp}
          done={(answer) => {
            props.done(answer, used);
          }}
          saved={kept.current.board}
          save={(board) => {
            keep({ ...kept.current, board });
          }}
        />
      )}
    </Clock>
  );
}

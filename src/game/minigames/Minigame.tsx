import "./minigames.css";
import type { FunctionComponent, JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { rulesOf, type MinigameType, type TaskAttempt, type WorkWeekRun } from "../../workweek";
import { useRun } from "../ww-hooks";
import { HelpButton } from "../HelpButton";
import { CableConnect } from "./cables";
import { CalendarTetris } from "./calendar";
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

/** How a try went, in a banner. */
export function GameResult({ quality }: { readonly quality: number }): JSX.Element {
  return (
    <p
      class={`mg__result ${quality === 1 ? "is-win" : quality === 0 ? "is-lose" : "is-part"}`}
      data-testid="minigame-result"
      role="status"
    >
      {quality === 1
        ? "Solved!"
        : quality === 0
          ? "Not solved."
          : `Partly done: ${String(Math.round(quality * 100))}%.`}
    </p>
  );
}

/**
 * A minigame attempt: what to do, Help, the game itself and, at the end, how it went. A game that
 * ends while its window is open leaves its board up under the result.
 */
export function Minigame({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element | null {
  useRun(run);
  const [asking, setAsking] = useState(false);
  const played = useRef(false);
  const g = attempt.game;
  if (!g) return null;
  const rules = rulesOf(g.gameType);
  const active = attempt.status === "active";
  if (active) played.current = true;
  const q = attempt.quality;
  if (!active && !(played.current && attempt.status === "completed"))
    return q === undefined ? null : <GameResult quality={q} />;
  const View = VIEWS[g.gameType] as unknown as FunctionComponent<GameProps<MinigameType>>;
  return (
    <div class={`mg${active ? "" : " is-over"}`} data-game={g.gameType}>
      {active ? (
        <div class="mg__head">
          <p>{rules.instruction}</p>
          <HelpButton
            run={run}
            active={!g.helped}
            effect={rules.helpEffect}
            onAsking={setAsking}
            onConfirm={() => {
              run.helpGame(attempt.id);
            }}
          />
        </div>
      ) : q === undefined ? null : (
        <GameResult quality={q} />
      )}
      <View
        key={attempt.id}
        people={run.files.peopleBank.people}
        level={g.level}
        seed={g.seed}
        helped={g.helped}
        waiting={asking}
        over={!active}
        saved={g.progress}
        save={(p) => {
          run.setGameProgress(attempt.id, p);
        }}
        done={(answer) => {
          run.submitGame(attempt.id, answer);
        }}
      />
    </div>
  );
}

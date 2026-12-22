import "./minigames.css";
import type { FunctionComponent, JSX } from "preact";
import { useState } from "preact/hooks";
import { rulesOf, type MinigameType, type TaskAttempt, type WorkWeekRun } from "../../workweek";
import { useRun } from "../ww-hooks";
import { HelpButton } from "../HelpButton";
import { CableConnect, CalendarTetris, CopierJam, SpreadsheetSum, SpotTheTypo } from "./puzzles";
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

/** A minigame attempt: what to do, Help, the game itself and, at the end, how it went. */
export function Minigame({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element | null {
  useRun(run);
  const [asking, setAsking] = useState(false);
  const g = attempt.game;
  if (!g) return null;
  const rules = rulesOf(g.gameType);
  if (attempt.status !== "active") {
    const q = attempt.quality;
    if (q === undefined) return null;
    return (
      <p class="mg__result" data-testid="minigame-result">
        {q === 1
          ? "Solved!"
          : q === 0
            ? "Not solved."
            : `Partly done: ${String(Math.round(q * 100))}%.`}
      </p>
    );
  }
  const View = VIEWS[g.gameType] as unknown as FunctionComponent<GameProps<MinigameType>>;
  return (
    <div class="mg" data-game={g.gameType}>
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
      <View
        key={attempt.id}
        people={run.files.peopleBank.people}
        level={g.level}
        seed={g.seed}
        helped={g.helped}
        waiting={asking}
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

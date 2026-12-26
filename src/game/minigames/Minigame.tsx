import "./minigames.css";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { isPractice, rulesOf, type TaskAttempt, type WorkWeekRun } from "../../workweek";
import { useRun } from "../ww-hooks";
import { HintButton } from "../HintButton";
import { bonusSeconds } from "../perks-in-play";
import { Board } from "./Board";
import { GameResult, useResultDue } from "./Result";
import { DifficultyContext, HelpUseless } from "./shared";
import { GameWords, useBacking } from "./looks";

/** A replay given up: the task stays as it was finished before, and no result is repeated. */
export function GaveUp(): JSX.Element {
  return (
    <p class="mg__result is-lose" data-testid="minigame-gave-up" role="status">
      Abandoned.
    </p>
  );
}

/** The result screen of a finished attempt in a run. */
function AttemptResult({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element | null {
  if (attempt.quality === undefined) return null;
  return (
    <GameResult
      quality={attempt.quality}
      // A Challenge pays for right answers, whatever the speed.
      score={run.challenge ? undefined : attempt.score}
      paid={run.paidFor(attempt.id) ?? { ep: 0, pp: 0 }}
    />
  );
}

/**
 * What takes the board's place once a try has ended (a minigame's or a Sudoku's): the result
 * screen, or that it was given up; undefined while the board shows.
 */
export function useEndScreen(run: WorkWeekRun, attempt: TaskAttempt): JSX.Element | undefined {
  const active = attempt.status === "active";
  const played = useRef(false);
  if (active) played.current = true;
  // Mastermind goes straight to the result, not to a board it did not play.
  const due = useResultDue(
    active,
    played.current && attempt.status === "completed" && !attempt.solvedByHint,
  );
  if (attempt.gaveUp === true) return <GaveUp />;
  return due ? <AttemptResult run={run} attempt={attempt} /> : undefined;
}

/**
 * A minigame attempt: what to do, Help and the game itself, then the result screen in their
 * place.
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
  const [useless, setUseless] = useState(false);
  const backing = useBacking();
  // Closing the window in the middle of a game is tiring (SCR-854).
  useEffect(
    () => () => {
      if (attempt.status === "active" && attempt.game) run.think("break");
    },
    [run, attempt],
  );
  const active = attempt.status === "active";
  const ended = useEndScreen(run, attempt);
  const g = attempt.game;
  if (!g) return null;
  const rules = rulesOf(g.gameType);
  if (ended) return ended;
  return (
    <DifficultyContext.Provider value={attempt.offer.task.difficulty}>
      <div
        class={`mg${active ? "" : " is-over"}${backing.class}`}
        style={backing.style}
        data-game={g.gameType}
        inert={!active}
      >
        {active ? (
          <div class="mg__head">
            <p>{rules.instruction}</p>
            <HintButton
              solves
              run={run}
              active={run.hasPerk("better-hints") || (!g.helped && !useless)}
              free={isPractice(attempt)}
              effect={rules.helpEffect}
              onAsking={setAsking}
              onConfirm={() => {
                run.helpGame(attempt.id);
              }}
            />
          </div>
        ) : null}
        <GameWords gameType={g.gameType} />
        <HelpUseless.Provider value={setUseless}>
          <Board
            key={attempt.id}
            gameType={g.gameType}
            people={run.files.peopleBank.people}
            level={g.level}
            seed={g.seed}
            helped={g.helped}
            waiting={asking}
            bonus={bonusSeconds(run)}
            over={!active}
            saved={g.progress}
            save={(p) => {
              run.setGameProgress(attempt.id, p);
            }}
            done={(answer, used) => {
              run.submitGame(attempt.id, answer, used);
            }}
          />
        </HelpUseless.Provider>
      </div>
    </DifficultyContext.Provider>
  );
}

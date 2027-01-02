import type { ComponentChildren, JSX } from "preact";
import { createContext } from "preact";
import { useContext, useEffect, useRef, useState } from "preact/hooks";
import { isPractice, rulesOf, type TaskAttempt, type WorkWeekRun } from "../../workweek";
import { useRun } from "../ww-hooks";
import { HintButton } from "../HintButton";
import { bonusSeconds } from "../perks-in-play";
import { Board } from "./Board";
import { GameResult, useResultDue, type RunPay } from "./Result";
import { DifficultyContext, HelpUseless } from "./shared";
import { useBacking } from "./looks";

/** A replay given up: the task stays as it was finished before, and no result is repeated. */
function GaveUp(): JSX.Element {
  return (
    <p class="mg__result is-lose" data-testid="minigame-gave-up" role="status">
      Abandoned.
    </p>
  );
}

/** What a finished attempt paid and could have, for its result screen. */
export const runPay = (run: WorkWeekRun, attempt: TaskAttempt): RunPay => ({
  paid: run.paidFor(attempt.id) ?? { ep: 0, pp: 0 },
  ppMax: run.maxPpFor(attempt),
  paysEp: run.earnsEp,
});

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
      // A Challenge pays a quiz for right answers, whatever the speed.
      score={run.challenge && attempt.trivia ? undefined : attempt.score}
      pay={runPay(run, attempt)}
    />
  );
}

/** Leaves the window a game is played in; unset where the window has its own way on. */
export const GameDone = createContext<(() => void) | undefined>(undefined);

/** More to press on an end screen, beside Done: Practice, or Play again. */
export const EndActions = createContext<ComponentChildren>(null);

/** The end screen with its way out (SCR-1901), every button in one row at the bottom. */
function EndScreen({ children }: { readonly children: JSX.Element }): JSX.Element {
  const done = useContext(GameDone);
  const more = useContext(EndActions);
  return (
    <>
      {children}
      {done || more ? (
        <p class="mg__done ww-bottom">
          {more}
          {done ? (
            <button
              type="button"
              class="computer__button ui-button--go mg__big"
              data-testid="game-done"
              onClick={done}
            >
              Done
            </button>
          ) : null}
        </p>
      ) : null}
    </>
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
  if (attempt.gaveUp !== true && !due) return undefined;
  return (
    <EndScreen>
      {attempt.gaveUp === true ? <GaveUp /> : <AttemptResult run={run} attempt={attempt} />}
    </EndScreen>
  );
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

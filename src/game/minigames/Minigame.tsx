import "./minigames.css";
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { isPractice, rulesOf, type TaskAttempt, type WorkWeekRun } from "../../workweek";
import { useRun } from "../ww-hooks";
import { HintButton } from "../HintButton";
import { bonusSeconds } from "../perks-in-play";
import { Board } from "./Board";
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

/** How a try went and what it scored, in a banner. */
export function GameResult({
  quality,
  score = quality,
}: {
  readonly quality: number;
  /** The share of the PP earned (SCR-810). */
  readonly score?: number | undefined;
}): JSX.Element {
  return (
    <p
      class={`mg__result ${quality === 1 ? "is-win" : quality === 0 ? "is-lose" : "is-part"}`}
      data-testid="minigame-result"
      role="status"
    >
      {quality === 1 ? "Solved!" : quality === 0 ? "Not solved." : "Partly done."}
      {quality === 0 ? "" : ` Score ${String(Math.round(score * 100))}%.`}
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
  const [useless, setUseless] = useState(false);
  const backing = useBacking();
  const played = useRef(false);
  // Closing the window in the middle of a game is tiring (SCR-854).
  useEffect(
    () => () => {
      if (attempt.status === "active" && attempt.game) run.think("break");
    },
    [run, attempt],
  );
  const g = attempt.game;
  if (!g) return null;
  const rules = rulesOf(g.gameType);
  const active = attempt.status === "active";
  if (active) played.current = true;
  const q = attempt.quality;
  if (attempt.gaveUp === true) return <GaveUp />;
  // Mastermind goes straight to the result, not to a board it did not play.
  if (!active && (attempt.solvedByHint || !(played.current && attempt.status === "completed")))
    return q === undefined ? null : <GameResult quality={q} score={attempt.score} />;
  return (
    <DifficultyContext.Provider value={attempt.offer.task.difficulty}>
      <div
        class={`mg${active ? "" : " is-over"}${backing.class}`}
        style={backing.style}
        data-game={g.gameType}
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
        ) : q === undefined ? null : (
          <GameResult quality={q} score={attempt.score} />
        )}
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

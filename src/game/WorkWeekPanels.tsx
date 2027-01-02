import type { ComponentChildren, JSX } from "preact";
import { useContext, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  boxShape,
  isPractice,
  isFilled,
  setCell,
  type Board,
  type TaskAttempt,
  type WorkWeekRun,
} from "../workweek";
import { Clock, TimeUp } from "./minigames/Clock";
import { EndActions, GameDone, Minigame, useEndScreen } from "./minigames/Minigame";
import { askQuestion } from "./ask";
import { DifficultyContext } from "./minigames/shared";
import { useCloseLocked } from "./close-lock";
import { useStage } from "./dock/stage";
import { useGameSound } from "./sound/context";
import { useBacking } from "./minigames/looks";
import { HintButton } from "./HintButton";
import { PausedContext, useModalKeys, useRun } from "./ww-hooks";
import { attemptStatus } from "./tasks/task-text";
import { CloseButton, HoldButton } from "../ui";

/** What a finished task did to the locks its reward names (SCR-331). */
export function UnlockLine(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element | null {
  const { run, attempt: a } = props;
  if (a.status !== "completed") return null;
  const text = run.access.resultText(a.offer.task.reward.unlock, a.quality === 1);
  return text === undefined ? null : (
    <p class="ww-unlock" data-testid="unlock-result">
      {text}
    </p>
  );
}

/** A modal panel in the computer's style. */
export function Panel(props: {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ComponentChildren;
  readonly actions?: JSX.Element | null;
  /** Gives up what is under way; shown in the interaction panel's strip when one is open. */
  readonly onAbandon?: (() => void) | undefined;
  /** Look of the window: a person talking, or a task. */
  readonly theme: "person" | "task";
  /** Fills the window (minigames). */
  readonly full?: boolean;
}): JSX.Element {
  useModalKeys(props.onClose);
  const locked = useCloseLocked();
  const inStrip = useStage(props.onAbandon);
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={props.title}>
      <div
        class={`computer__screen computer__screen--${props.theme} ww-panel${props.full ? " ww-panel--full" : ""}`}
      >
        <div class="computer__bar">
          <span>{props.title}</span>
          <span class="computer__bar-actions">
            {props.actions}
            {props.onAbandon && !inStrip ? (
              <HoldButton class="computer__button ui-button--danger" onHold={props.onAbandon}>
                Abandon
              </HoldButton>
            ) : null}
            {locked ? null : <CloseButton onClose={props.onClose} />}
          </span>
        </div>
        <div class="ww-panel__body">
          <GameDone.Provider value={props.onClose}>{props.children}</GameDone.Provider>
        </div>
      </div>
    </div>
  );
}

/** Where a task stands; a finished game says it on its own result screen. */
function AttemptStatusLine({ attempt: a }: { readonly attempt: TaskAttempt }): JSX.Element | null {
  const own = (a.game ?? a.sudoku) && a.status === "completed";
  return a.gaveUp === true || own ? null : <p class="ww-tasks__meta">{attemptStatus(a)}</p>;
}

/** The button that plays a repeatable game once more, when the task has one. */
function playAgain(run: WorkWeekRun, id: string): JSX.Element | null {
  return run.canReplay(id) ? (
    <button
      type="button"
      class="computer__button ui-button--again mg__big"
      onClick={() => run.replay(id)}
    >
      Play again
    </button>
  ) : null;
}

/** What a task window holds: where to go for it, or the game or quiz itself. */
function TaskBody(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
  readonly goTo: string | undefined;
  /** Play again, for a repeatable game. */
  readonly again: JSX.Element | null;
}): JSX.Element {
  const { run, attempt: a, goTo, again } = props;
  if (goTo !== undefined)
    return (
      <>
        <p class="ww-place" role="status">
          This task is done {goTo}. Go there and use it (marked with a flag).
        </p>
        {again ? <p class="ww-bottom">{again}</p> : null}
      </>
    );
  // A game's end screen has the row of buttons; anything else gets one of its own.
  return (
    <EndActions.Provider value={again}>
      {a.trivia ? <Quiz attempt={a} /> : null}
      {a.sudoku ? <Sudoku key={a.plays ?? 0} run={run} attempt={a} /> : null}
      {a.game ? <Minigame key={a.plays ?? 0} run={run} attempt={a} /> : null}
      {again && !a.sudoku && !a.game ? <p class="ww-bottom">{again}</p> : null}
    </EndActions.Provider>
  );
}

/** A quiz or Sudoku task (WW1.1-04). Closing keeps it active; Abandon ends it. */
export function TaskPanel(props: {
  readonly run: WorkWeekRun;
  readonly attemptId: string;
  /** Opened by using the object the task is played at (SCR-570). */
  readonly atPlace?: boolean;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { run } = props;
  useRun(run);
  const a = run.attempts.get(props.attemptId);
  if (!a) return null;
  const goTo = props.atPlace === true ? undefined : run.placeToGo(a);
  const abandon = run.canAbandon(a.id)
    ? (): void => {
        run.abandon(a.id);
        // Taken back (SCR-1551): there is no attempt left to show.
        if (!run.attempts.has(a.id)) props.onClose();
      }
    : undefined;
  const again = playAgain(run, a.id);
  return (
    <Panel
      title={a.offer.task.title}
      onClose={props.onClose}
      onAbandon={abandon}
      full={goTo === undefined && (!!a.sudoku || !!a.game)}
      theme="task"
    >
      <AttemptStatusLine attempt={a} />
      <TaskBody run={run} attempt={a} goTo={goTo} again={again} />
      <UnlockLine run={run} attempt={a} />
    </Panel>
  );
}

/** A quiz task's way in: its questions are asked one at a time, each against a clock. */
export function Quiz({ attempt }: { readonly attempt: TaskAttempt }): JSX.Element | null {
  if (!attempt.trivia || attempt.status !== "active") return null;
  return (
    <p>
      <button
        type="button"
        class="computer__button ww-offer__accept"
        data-testid="quiz-start"
        onClick={() => {
          askQuestion({ kind: "trivia", attemptId: attempt.id });
        }}
      >
        Start
      </button>
    </p>
  );
}

/** Digits 1–6 and Backspace call the latest `putRef.current`; the panel swallows keys at the window. */
export function useDigitKeys(): { current: (v: number) => void } {
  const putRef = useRef<(v: number) => void>(() => undefined);
  const paused = useRef(false);
  paused.current = useContext(PausedContext);
  // A layout effect listens before the panel's key trap (a plain effect), which swallows every key.
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (paused.current) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 6) putRef.current(n);
      else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") putRef.current(0);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return putRef;
}

/** How a cell relates to the selected one: the same number, the same line or box, or neither. */
function relation(
  board: Board,
  box: { readonly rows: number; readonly cols: number },
  selected: readonly [number, number] | undefined,
  r: number,
  c: number,
): string {
  if (!selected) return "";
  const [sr, sc] = selected;
  const value = board[r]?.[c] ?? 0;
  if (value !== 0 && board[sr]?.[sc] === value) return "is-same";
  const inBox =
    Math.floor(sr / box.rows) === Math.floor(r / box.rows) &&
    Math.floor(sc / box.cols) === Math.floor(c / box.cols);
  return sr === r || sc === c || inBox ? "is-peer" : "";
}

/** The cells of a Sudoku board; locked once the attempt is over. */
export function SudokuGrid(props: {
  readonly board: Board;
  readonly givens: Board;
  readonly selected: readonly [number, number] | undefined;
  readonly active: boolean;
  readonly onSelect: (cell: [number, number]) => void;
}): JSX.Element {
  const { board, givens, selected } = props;
  const n = board.length;
  const shape = boxShape(n) ?? { rows: 2, cols: 2 };
  return (
    <div
      class="ww-sudoku__grid"
      role="grid"
      aria-label={`Sudoku, ${String(n)} by ${String(n)}`}
      style={{ "--ww-sudoku-n": n }}
    >
      {board.map((row, r) =>
        row.map((v, c) => {
          const given = (givens[r]?.[c] ?? 0) !== 0;
          const mark = relation(board, shape, selected, r, c);
          const cls = [
            "ww-sudoku__cell",
            mark,
            given ? "is-given" : "",
            selected?.[0] === r && selected[1] === c ? "is-selected" : "",
            c % shape.cols === shape.cols - 1 && c < n - 1 ? "box-right" : "",
            r % shape.rows === shape.rows - 1 && r < n - 1 ? "box-bottom" : "",
          ].join(" ");
          return (
            <button
              key={`${String(r)}-${String(c)}`}
              type="button"
              role="gridcell"
              class={cls}
              disabled={!props.active}
              aria-label={`Row ${String(r + 1)}, column ${String(c + 1)}: ${v === 0 ? "empty" : String(v)}`}
              onClick={() => {
                if (!given) props.onSelect([r, c]);
              }}
            >
              {v === 0 ? (
                ""
              ) : (
                <span key={v} class="ww-sudoku__num">
                  {v}
                </span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}

/** The grid of a Sudoku attempt, with the hint button and the number pad. */
export function Sudoku({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element {
  useRun(run);
  const s = attempt.sudoku;
  const [sel, setSel] = useState<[number, number] | undefined>();
  const [board, setBoard] = useState(s?.board ?? []);
  const [asking, setAsking] = useState(false);
  const putRef = useDigitKeys();
  const backing = useBacking();
  const play = useGameSound();
  const ended = useEndScreen(run, attempt);
  const active = attempt.status === "active";
  if (!s) return <></>;
  if (ended) return ended;
  const n = board.length;
  const put = (v: number): void => {
    if (!sel || !active) return;
    const next = setCell(s.givens, board, sel[0], sel[1], v);
    // Pencil for a digit, a lower tap for erasing; nothing on a given.
    if (next[sel[0]]?.[sel[1]] !== board[sel[0]]?.[sel[1]])
      play(v === 0 ? "tap" : "scribble", v === 0 ? 0.8 : 1);
    setBoard(next);
    run.setBoard(attempt.id, next);
  };
  putRef.current = put;
  const view = (
    <div class="ww-sudoku">
      <SudokuGrid
        board={board}
        givens={s.givens}
        selected={sel}
        active={active}
        onSelect={(cell) => {
          play("tick");
          setSel(cell);
        }}
      />
      <SudokuPad
        size={n}
        active={active}
        filled={isFilled(board)}
        onPut={put}
        onSubmit={() => {
          run.submitSudoku(attempt.id);
        }}
      />
    </div>
  );
  return (
    <div class={`ww-sudoku-wrap${backing.class}`} style={backing.style} inert={!active}>
      <HintButton
        solves
        run={run}
        active={active}
        free={isPractice(attempt)}
        effect="Fills in most of the board."
        onAsking={setAsking}
        onConfirm={() => {
          if (run.helpSudoku(attempt.id)) setBoard(s.board);
        }}
      />
      {active ? <p class="mg__how">Fill each row, column and box with 1 to {n}.</p> : null}
      <DifficultyContext.Provider value={attempt.offer.task.difficulty}>
        {s.seconds === undefined ? (
          view
        ) : (
          <TimedSudoku run={run} attempt={attempt} seconds={s.seconds} stopped={asking}>
            {view}
          </TimedSudoku>
        )}
      </DifficultyContext.Provider>
    </div>
  );
}

/** A Sudoku with a time limit (SCR-760): when it runs out, the board is submitted as it is. */
function TimedSudoku(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
  readonly seconds: number;
  readonly stopped: boolean;
  readonly children: JSX.Element;
}): JSX.Element {
  const { run, attempt } = props;
  const elapsed = attempt.sudoku?.elapsed;
  const active = attempt.status === "active";
  return (
    <Clock
      seconds={props.seconds}
      initial={elapsed ? { started: true, t: elapsed } : undefined}
      save={(clock) => {
        run.setSudokuElapsed(attempt.id, clock.t);
      }}
      stopped={props.stopped}
      over={!active}
    >
      {(timeUp) => (
        <>
          {timeUp && active ? (
            <TimeUp
              onUp={() => {
                run.submitSudoku(attempt.id);
              }}
            />
          ) : null}
          {props.children}
        </>
      )}
    </Clock>
  );
}

/** The digits, Erase and Submit of a Sudoku. */
export function SudokuPad(props: {
  readonly size: number;
  readonly active: boolean;
  readonly filled: boolean;
  readonly onPut: (n: number) => void;
  readonly onSubmit: () => void;
}): JSX.Element {
  const { active } = props;
  return (
    <div class={`ww-sudoku__pad${props.size === 4 ? " is-small" : ""}`}>
      {Array.from({ length: props.size }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          class="computer__button ui-button--control"
          disabled={!active}
          onClick={() => {
            props.onPut(n);
          }}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        class="computer__button ui-button--control"
        disabled={!active}
        onClick={() => {
          props.onPut(0);
        }}
      >
        Erase
      </button>
      <button
        type="button"
        class="computer__button ui-button--go"
        disabled={!active || !props.filled}
        onClick={props.onSubmit}
      >
        Submit
      </button>
    </div>
  );
}

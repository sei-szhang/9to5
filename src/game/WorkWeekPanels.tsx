import type { ComponentChildren, JSX } from "preact";
import { useContext, useEffect, useRef, useState } from "preact/hooks";
import {
  conflicts,
  isFilled,
  setCell,
  type DialogueLine,
  type TaskAttempt,
  type WorkWeekRun,
} from "../workweek";
import { OfferCard, PausedContext, attemptStatus, useModalKeys, useRun } from "./WorkWeekUi";

const BADGE_TEXT = { ambient: "Chat", conversation: "Work talk", task: "Task offer" } as const;

/** A modal panel in the computer's style. */
function Panel(props: {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ComponentChildren;
  readonly actions?: JSX.Element | null;
  /** Look of the window: a person talking, or a task. */
  readonly theme: "person" | "task";
  /** Fills the window (Sudoku). */
  readonly full?: boolean;
}): JSX.Element {
  useModalKeys(props.onClose);
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={props.title}>
      <div
        class={`computer__screen computer__screen--${props.theme} ww-panel${props.full ? " ww-panel--full" : ""}`}
      >
        <div class="computer__bar">
          <span>{props.title}</span>
          <span class="computer__bar-actions">
            {props.actions}
            <button type="button" class="computer__button" onClick={props.onClose}>
              Close
            </button>
          </span>
        </div>
        <div class="ww-panel__body">{props.children}</div>
      </div>
    </div>
  );
}

/**
 * Talking to a coworker (WW1.1-03, WW1.1-05): the availability badge with its text, the
 * personality label beside its color, an ambient line, today's work conversation or task offer,
 * and a separate Confirm for an active talk task.
 */
export function CoworkerPanel(props: {
  readonly run: WorkWeekRun;
  readonly coworkerId: string;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { run, coworkerId } = props;
  useRun(run);
  const [ambient] = useState<DialogueLine | undefined>(() => run.nextAmbient(coworkerId));
  const [reply, setReply] = useState<{ line: DialogueLine | undefined; delta: number }>();
  const view = run.view(coworkerId);
  if (!view) return null;
  return (
    <Panel title={view.name} onClose={props.onClose} theme="person">
      <div class="ww-person">
        <span class="ww-person__swatch" style={{ background: view.personality.color }} />
        <span>
          {view.title} · <strong>{view.personality.label}</strong>
        </span>
        <span class={`ww-badge ww-badge--${view.badge}`}>{BADGE_TEXT[view.badge]}</span>
      </div>
      {ambient ? <p class="ww-line">“{ambient.text}”</p> : null}
      {view.talkTasks.map((a) => (
        <div key={a.id} class="ww-offer">
          <strong>{a.offer.task.title}</strong>
          <p class="ww-offer__desc">{a.offer.task.description}</p>
          <button type="button" class="computer__button" onClick={() => run.confirmTalk(a.id)}>
            Confirm the handoff
          </button>
        </div>
      ))}
      {view.prompt && !reply ? (
        <div class="ww-prompt">
          <p>
            <strong>Work talk:</strong> {view.prompt.question}
          </p>
          {view.prompt.choices.map((c, i) => (
            <button
              key={c.id}
              type="button"
              class="computer__button ww-choice"
              onClick={() => {
                setReply(run.answerPrompt(coworkerId, c.id));
              }}
            >
              <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
            </button>
          ))}
        </div>
      ) : null}
      {reply ? (
        <p class="ww-line">
          “{reply.line?.text ?? "Thanks."}”{" "}
          <span class="ww-delta">
            Reputation {reply.delta >= 0 ? "+" : ""}
            {reply.delta}
          </span>
        </p>
      ) : null}
      {view.offer ? <OfferCard run={run} offer={view.offer} /> : null}
    </Panel>
  );
}

/** A quiz or Sudoku task (WW1.1-04). Closing keeps it active; Abandon ends it. */
export function TaskPanel(props: {
  readonly run: WorkWeekRun;
  readonly attemptId: string;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { run } = props;
  useRun(run);
  const a = run.attempts.get(props.attemptId);
  if (!a) return null;
  const abandon =
    a.status === "active" ? (
      <button
        type="button"
        class="computer__button"
        onClick={() => {
          run.abandon(a.id);
        }}
      >
        Abandon
      </button>
    ) : null;
  return (
    <Panel
      title={a.offer.task.title}
      onClose={props.onClose}
      actions={abandon}
      full={!!a.sudoku}
      theme="task"
    >
      <p class="ww-tasks__meta">{attemptStatus(a)}</p>
      {a.trivia ? <Quiz run={run} attempt={a} /> : null}
      {a.sudoku ? <Sudoku run={run} attempt={a} /> : null}
    </Panel>
  );
}

function Quiz({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element {
  const trivia = attempt.trivia;
  if (!trivia) return <></>;
  return (
    <div class="ww-quiz">
      {trivia.questions.map((q) => {
        const given = trivia.answers[q.id];
        return (
          <div key={q.id} class="ww-quiz__q">
            <p>
              <strong>{q.question}</strong>
            </p>
            {q.choices.map((c, i) => {
              const mark =
                given === undefined
                  ? ""
                  : c.id === q.correctChoiceId
                    ? " is-right"
                    : c.id === given
                      ? " is-wrong"
                      : "";
              return (
                <button
                  key={c.id}
                  type="button"
                  class={`computer__button ww-choice${mark}`}
                  disabled={given !== undefined || attempt.status !== "active"}
                  onClick={() => run.answer(attempt.id, q.id, c.id)}
                >
                  <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
                </button>
              );
            })}
            {given !== undefined ? (
              <p class="ww-line">
                {given === q.correctChoiceId ? "Correct. " : "Not quite. "}
                {q.explanation}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function Sudoku({
  run,
  attempt,
}: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
}): JSX.Element {
  const s = attempt.sudoku;
  const [sel, setSel] = useState<[number, number] | undefined>();
  const [board, setBoard] = useState(s?.board ?? []);
  const putRef = useRef<(v: number) => void>(() => undefined);
  const paused = useRef(false);
  paused.current = useContext(PausedContext);
  // The panel swallows keys at the window (capture), so digits are read there, before it.
  useEffect(() => {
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
  if (!s) return <></>;
  const active = attempt.status === "active";
  const bad = conflicts(board);
  const put = (v: number): void => {
    if (!sel || !active) return;
    const next = setCell(s.givens, board, sel[0], sel[1], v);
    setBoard(next);
    run.setBoard(attempt.id, next);
  };
  putRef.current = put;
  return (
    <div class="ww-sudoku">
      <div class="ww-sudoku__grid" role="grid" aria-label="Sudoku, 6 by 6">
        {board.map((row, r) =>
          row.map((v, c) => {
            const given = (s.givens[r]?.[c] ?? 0) !== 0;
            const cls = [
              "ww-sudoku__cell",
              given ? "is-given" : "",
              sel?.[0] === r && sel[1] === c ? "is-selected" : "",
              bad.has(`${String(r)},${String(c)}`) ? "is-conflict" : "",
              c === 2 ? "box-right" : "",
              r % 2 === 1 && r < 5 ? "box-bottom" : "",
            ].join(" ");
            return (
              <button
                key={`${String(r)}-${String(c)}`}
                type="button"
                role="gridcell"
                class={cls}
                aria-label={`Row ${String(r + 1)}, column ${String(c + 1)}: ${v === 0 ? "empty" : String(v)}`}
                onClick={() => {
                  if (!given) setSel([r, c]);
                }}
              >
                {v === 0 ? "" : v}
              </button>
            );
          }),
        )}
      </div>
      <SudokuPad
        active={active}
        filled={isFilled(board)}
        onPut={put}
        onSubmit={() => {
          run.submitSudoku(attempt.id);
        }}
      />
    </div>
  );
}

function SudokuPad(props: {
  readonly active: boolean;
  readonly filled: boolean;
  readonly onPut: (n: number) => void;
  readonly onSubmit: () => void;
}): JSX.Element {
  const { active } = props;
  return (
    <div class="ww-sudoku__pad">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <button
          key={n}
          type="button"
          class="computer__button"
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
        class="computer__button"
        disabled={!active}
        onClick={() => {
          props.onPut(0);
        }}
      >
        Erase
      </button>
      <button
        type="button"
        class="computer__button ww-offer__accept"
        disabled={!active || !props.filled}
        onClick={props.onSubmit}
      >
        Submit
      </button>
    </div>
  );
}

/** "A", "B", "C"… for the nth answer of a multiple-choice question. */
export function choiceLetter(index: number): string {
  return String.fromCharCode(65 + (index % 26));
}

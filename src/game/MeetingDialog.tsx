import type { JSX } from "preact";
import { Minigame } from "./minigames/Minigame";
import { useEffect, useRef, useState } from "preact/hooks";
import { formatClock, minutesOf, type MeetingView, type WorkWeekRun } from "../workweek";
import { isKey } from "./keybindings";
import { rewardText } from "./Calendar";
import {
  choiceLetter,
  HelpButton,
  InsightHint,
  NoticedNote,
  Quiz,
  signed,
  Sudoku,
  UnlockLine,
} from "./WorkWeekPanels";
import { releaseFocus, useRun } from "./ww-hooks";

/**
 * Takes the keyboard from whatever had it (a chat input) and gives it back to the page on close.
 * No key trap: the play keys check for a meeting dialog themselves (a trap lost the next key press
 * on CI's Chrome, SCR-140).
 */
function useFocusReset(): void {
  useEffect(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    return releaseFocus;
  }, []);
}

/** "In the room while it is starting": join, or step back outside (Esc does the same). */
export function JoinMeetingDialog(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly onJoin: () => void;
  readonly onDecline: () => void;
}): JSX.Element | null {
  useFocusReset();
  const decline = useRef(props.onDecline);
  decline.current = props.onDecline;
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "cancel") || e.repeat) return;
      e.stopImmediatePropagation();
      decline.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  const entry = props.run.calendar().find((e) => e.meeting.id === props.meetingId);
  if (!entry) return null;
  const m = entry.meeting;
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="Join meeting">
      <div class="computer__screen computer__screen--task ww-panel">
        <div class="computer__bar">
          <span>{m.title}</span>
        </div>
        <div class="ww-panel__body">
          <dl class="ww-offer__facts">
            <dt>When</dt>
            <dd>
              {formatClock(minutesOf(m.start))}–{formatClock(minutesOf(m.end))}
            </dd>
            <dt>Tasks</dt>
            <dd>
              {entry.taskCount} meeting {entry.taskCount === 1 ? "task" : "tasks"}
            </dd>
            <dt>Rewards</dt>
            <dd>{rewardText(entry)}</dd>
          </dl>
          <div class="ww-cal__actions">
            <button
              type="button"
              class="computer__button ww-offer__accept"
              data-testid="meeting-join"
              onClick={props.onJoin}
            >
              Join meeting
            </button>
            <button
              type="button"
              class="computer__button"
              data-testid="meeting-not-now"
              onClick={props.onDecline}
            >
              Not now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** One reputation question asked in the meeting, with its outcome once answered. */
function MeetingPrompt(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly step: Extract<MeetingView["step"], { kind: "prompt" }>;
}): JSX.Element {
  const { run, meetingId, step } = props;
  const { prompt, odds, result } = step;
  const chosen = prompt.choices.find((c) => c.id === result?.choiceId);
  const access = result && run.access.resultText(chosen?.reward.unlock, result.won);
  return (
    <div class="ww-prompt">
      <p>
        <strong>Question for you:</strong> {prompt.question}
      </p>
      {prompt.choices.map((c, i) => {
        const win = odds[c.id] ?? c.reward.percent;
        return (
          <button
            key={c.id}
            type="button"
            class={`computer__button ww-choice${result?.choiceId === c.id ? (result.won ? " is-right" : " is-wrong") : ""}`}
            data-testid={`prompt-choice-${c.id}`}
            disabled={result !== undefined}
            onClick={() => run.answerMeetingPrompt(meetingId, c.id)}
          >
            <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
            <NoticedNote choice={c} />
            <span class="ww-odds">
              <span class="ww-odds__win">
                {signed(c.reward.reputation)}R ({win}%)
              </span>
              <span class="ww-odds__lose">
                {signed(c.penalty.reputation)}R ({100 - win}%)
              </span>
            </span>
          </button>
        );
      })}
      {result ? null : <InsightHint prompt={prompt} />}
      {result ? (
        <p class="ww-line" data-testid="prompt-result">
          {result.won ? "Paid off" : "Backfired"}: Reputation {signed(result.delta)} (
          {result.percent}% chance)
          {access === undefined ? null : (
            <span class="ww-unlock" data-testid="unlock-result">
              {" "}
              {access}
            </span>
          )}
        </p>
      ) : (
        <HelpButton
          run={run}
          active={!step.helped}
          effect="Raises the chance of the good outcome of every answer by a random amount."
          onConfirm={() => run.helpMeetingPrompt(meetingId)}
        />
      )}
    </div>
  );
}

/** Under the answer that lost the run (SCR-1450). */
export function BelowMinimumLine(props: {
  readonly run: WorkWeekRun;
  readonly action: string;
}): JSX.Element | null {
  if (!props.run.belowMinimum) return null;
  return (
    <p class="ww-below" role="alert">
      Your Reputation fell below the minimum of {String(props.run.minReputation)}. {props.action}
    </p>
  );
}

/** Leaving early needs a confirmation: finished rewards stay, the meeting cannot be rejoined. */
function LeaveConfirm(props: {
  readonly onLeave: () => void;
  readonly onStay: () => void;
}): JSX.Element {
  return (
    <div class="ww-help__confirm" role="alertdialog" aria-label="Confirm leaving">
      <p>
        <strong>Leave the meeting?</strong> You keep the rewards of finished tasks. The rest pays
        nothing, you cannot rejoin, and the clock moves to the meeting's end.
      </p>
      <button
        type="button"
        class="computer__button"
        data-testid="meeting-leave-confirm"
        onClick={props.onLeave}
      >
        Leave meeting
      </button>{" "}
      <button type="button" class="computer__button" onClick={props.onStay}>
        Stay
      </button>
    </div>
  );
}

/** The current task (quiz or Sudoku) or reputation question. */
function MeetingStep(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly step: MeetingView["step"];
}): JSX.Element {
  const { run, meetingId, step } = props;
  if (step.kind === "prompt")
    return <MeetingPrompt key={step.prompt.id} run={run} meetingId={meetingId} step={step} />;
  const a = step.attempt;
  return (
    <div key={a.id}>
      <h3 class="ww-cal__heading">{a.offer.task.title}</h3>
      <p class="ww-offer__desc">{a.offer.task.description}</p>
      {a.trivia ? <Quiz run={run} attempt={a} /> : null}
      {a.sudoku ? <Sudoku run={run} attempt={a} /> : null}
      {a.game ? <Minigame run={run} attempt={a} /> : null}
      {a.outcome === "solved" ? <p class="ww-line">Solved.</p> : null}
      {a.outcome === "failed" ? <p class="ww-line">Not solved.</p> : null}
      <UnlockLine run={run} attempt={a} />
    </div>
  );
}

/**
 * The meeting (round 3 item 29, #105): the authored opening lines, then the chain of tasks and
 * questions, one at a time, with a count. It has no Close: finish it, or abandon it.
 */
export function MeetingDialog(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly onLeave: () => void;
}): JSX.Element | null {
  const { run, meetingId } = props;
  useRun(run);
  useFocusReset();
  const [leaving, setLeaving] = useState(false);
  const v = run.meetingView(meetingId);
  if (!v) return null;
  const last = v.index + 1 === v.total;
  const left = v.total - v.index - 1;
  const { step } = v;
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={v.meeting.title}>
      <div
        class={`computer__screen computer__screen--task ww-panel${step.kind === "task" && (step.attempt.sudoku ?? step.attempt.game) ? " ww-panel--full" : ""}`}
      >
        <div class="computer__bar">
          <span>{v.meeting.title}</span>
          <span class="computer__bar-actions">
            <button
              type="button"
              class="computer__button"
              data-testid="meeting-leave"
              onClick={() => {
                setLeaving(true);
              }}
            >
              Abandon
            </button>
          </span>
        </div>
        <div class="ww-panel__body">
          {leaving ? (
            <LeaveConfirm
              onLeave={props.onLeave}
              onStay={() => {
                setLeaving(false);
              }}
            />
          ) : null}
          <p class="ww-tasks__meta" data-testid="meeting-progress">
            Task {v.index + 1} of {v.total}, {left} left
          </p>
          {v.index === 0
            ? v.meeting.lines.map((l, i) => (
                <p key={i} class="ww-line">
                  <strong>{l.speaker}:</strong> “{l.text}”
                </p>
              ))
            : null}
          <MeetingStep run={run} meetingId={meetingId} step={step} />
          <BelowMinimumLine run={run} action="Press See day results." />
          {v.stepDone || run.belowMinimum ? (
            <div class="ww-cal__actions">
              <button
                type="button"
                class="computer__button ww-offer__accept"
                data-testid="meeting-next"
                onClick={() => {
                  if (last || run.belowMinimum) props.onLeave();
                  else run.nextMeetingStep(meetingId);
                }}
              >
                {run.belowMinimum ? "See day results" : last ? "Finish meeting" : "Next"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

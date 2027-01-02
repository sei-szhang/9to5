import { BelowMinimumLine } from "./BelowMinimumLine";
import type { JSX } from "preact";
import { Minigame } from "./minigames/Minigame";
import { ConfirmPopup } from "./ConfirmPopup";
import { MeetingTalk } from "./MeetingTalk";
import { useEffect, useRef, useState } from "preact/hooks";
import { formatClock, minutesOf, type MeetingView, type WorkWeekRun } from "../workweek";
import { isKey } from "./keybindings";
import { rewardText } from "./Calendar";
import { askQuestion } from "./ask";
import { signed } from "./words";
import { Sudoku, UnlockLine, Quiz } from "./WorkWeekPanels";
import { attemptStatus } from "./tasks/task-text";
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

/** One reputation question of the meeting: the way in, then how it went. */
function MeetingPrompt(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly step: Extract<MeetingView["step"], { kind: "prompt" }>;
  readonly done: boolean;
}): JSX.Element {
  const { run, meetingId, step, done } = props;
  const { prompt, result } = step;
  const chosen = prompt.choices.find((c) => c.id === result?.choiceId);
  const access = result && run.access.resultText(chosen?.reward.unlock, result.won);
  return (
    <div class="ww-prompt">
      <p>
        <strong>Question for you</strong>
      </p>
      {result ? (
        <p class="ww-line" data-testid="meeting-result">
          {prompt.question} {result.won ? "Paid off" : "Backfired"}: Reputation{" "}
          {signed(result.delta)}
          {access === undefined ? null : (
            <span class="ww-unlock" data-testid="unlock-result">
              {" "}
              {access}
            </span>
          )}
        </p>
      ) : done ? (
        <p class="ww-line">Abandoned.</p>
      ) : (
        <p>
          <button
            type="button"
            class="computer__button ww-offer__accept"
            data-testid="question-start"
            onClick={() => {
              askQuestion({ kind: "meeting", meetingId });
            }}
          >
            Start
          </button>
        </p>
      )}
    </div>
  );
}

/** The current task (quiz or Sudoku) or reputation question. */
function MeetingStep(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly view: MeetingView;
}): JSX.Element {
  const { run, meetingId } = props;
  const { step, stepDone: done } = props.view;
  if (step.kind === "prompt")
    return (
      <div key={step.prompt.id}>
        <MeetingPrompt run={run} meetingId={meetingId} step={step} done={done} />
      </div>
    );
  const a = step.attempt;
  return (
    <div key={a.id}>
      <h3 class="ww-cal__heading">{a.offer.task.title}</h3>
      <p class="ww-offer__desc">{a.offer.task.description}</p>
      {a.trivia ? <Quiz attempt={a} /> : null}
      {a.trivia && a.status !== "active" ? <p class="ww-line">{attemptStatus(a)}.</p> : null}
      {a.sudoku ? <Sudoku run={run} attempt={a} /> : null}
      {a.game ? <Minigame run={run} attempt={a} /> : null}
      {a.trivia && a.outcome === "solved" ? <p class="ww-line">Solved.</p> : null}
      {a.trivia && a.outcome === "failed" ? <p class="ww-line">Not solved.</p> : null}
      <UnlockLine run={run} attempt={a} />
    </div>
  );
}

/**
 * The meeting (round 3 item 29, #105): people talk in the interaction panel (SCR-2460), then the
 * chain of tasks and questions, one at a time, with a count. It has no Close: finish it, or
 * abandon it, which a pop-up asks about.
 */
export function MeetingDialog(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly onLeave: () => void;
}): JSX.Element | null {
  const { run, meetingId } = props;
  useRun(run);
  useFocusReset();
  const [leaving, setLeaving] = useState(false);
  const v = run.meetingView(meetingId);
  if (!v) return null;
  const { talk } = v;
  const abandon = (
    <button
      type="button"
      class="computer__button ui-button--danger"
      data-testid="meeting-leave"
      onClick={() => {
        setLeaving(true);
      }}
    >
      Abandon
    </button>
  );
  const confirm = leaving ? (
    <LeaveConfirm
      onLeave={props.onLeave}
      onStay={() => {
        setLeaving(false);
      }}
    />
  ) : null;
  if (talk) {
    const picture = run.files.scheduleBank.meetingImageId;
    return (
      <>
        <MeetingTalk
          run={run}
          title={v.meeting.title}
          picture={picture === undefined ? undefined : props.images?.get(picture)}
          line={talk}
          held={leaving}
          abandon={abandon}
          onContinue={() => {
            run.hearMeetingLine(meetingId);
          }}
        />
        {confirm}
      </>
    );
  }
  return (
    <>
      <MeetingWindow
        run={run}
        meetingId={meetingId}
        view={v}
        abandon={abandon}
        onLeave={props.onLeave}
      />
      {confirm}
    </>
  );
}

/** The window of the step at hand. */
function MeetingWindow(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
  readonly view: MeetingView;
  readonly abandon: JSX.Element;
  readonly onLeave: () => void;
}): JSX.Element {
  const { run, meetingId, view: v } = props;
  const last = v.index + 1 === v.total;
  const left = v.total - v.index - 1;
  const { step } = v;
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={v.meeting.title}>
      <div
        class={`computer__screen computer__screen--task ww-panel ww-meeting${step.kind === "task" && (step.attempt.sudoku ?? step.attempt.game) ? " ww-panel--full" : ""}`}
      >
        <div class="computer__bar">
          <span>{v.meeting.title}</span>
          <span class="computer__bar-actions">{props.abandon}</span>
        </div>
        <div class="ww-panel__body">
          <p class="ww-tasks__meta" data-testid="meeting-progress">
            Task {v.index + 1} of {v.total}, {left} left
          </p>
          <MeetingStep run={run} meetingId={meetingId} view={v} />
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

/** Asked in a pop-up over everything: finished rewards stay, the meeting cannot be rejoined. */
function LeaveConfirm(props: {
  readonly onLeave: () => void;
  readonly onStay: () => void;
}): JSX.Element {
  const stay = useRef(props.onStay);
  stay.current = props.onStay;
  // Esc stays. The talk's panel hands it on itself; a task window has nobody else to.
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "cancel") || e.repeat) return;
      e.stopImmediatePropagation();
      stay.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return (
    <div class="ww-meeting-confirm">
      <ConfirmPopup
        label="Confirm leaving"
        confirm="Leave meeting"
        cancel="Stay"
        danger
        testId="meeting-leave-confirm"
        onConfirm={props.onLeave}
        onCancel={props.onStay}
      >
        <strong>Leave the meeting?</strong> Finished tasks still pay. You cannot rejoin.
      </ConfirmPopup>
    </div>
  );
}

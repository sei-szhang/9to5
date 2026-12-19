import { createContext, type JSX } from "preact";
import { useContext, useEffect, useReducer, useRef, useState } from "preact/hooks";
import {
  arrangeTasks,
  DIFFICULTY_COLORS,
  dayName,
  rewardText,
  minutesLeft,
  STATUS_COLORS,
  TYPE_COLORS,
  formatTimeLeft,
  TYPE_LABELS,
  WEEKDAYS,
  type StatusFilter,
  type TaskActivity,
  type TaskSort,
  type TypeFilter,
  formatClock,
  formatDeadline,
  minutesOf,
  type Offer,
  type TaskAttempt,
  type WorkWeekRun,
} from "../workweek";

/** Re-renders the caller whenever the run changes. */
export function useRun(run: WorkWeekRun | undefined): void {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(
    () =>
      run?.subscribe(() => {
        bump(undefined);
      }),
    [run],
  );
}

/** True while the game menu is open on top of a panel: the panel shows but takes no input. */
export const PausedContext = createContext(false);

/**
 * Captures keys while a panel is open (typing never moves the player); Esc closes it. While the
 * game menu is on top of the panel it lets every key through to the menu.
 */
export function useModalKeys(onClose: () => void): void {
  const close = useRef(onClose);
  close.current = onClose;
  const paused = useRef(false);
  paused.current = useContext(PausedContext);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (paused.current) return;
      e.stopImmediatePropagation();
      if (e.code === "Escape") close.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** Title, objective, difficulty, exact EP, PP range and deadline, with Accept (WW1.1-02). */
export function OfferCard(props: {
  readonly run: WorkWeekRun;
  readonly offer: Offer;
  readonly onAccepted?: (attempt: TaskAttempt) => void;
}): JSX.Element {
  const { run, offer } = props;
  const t = offer.task;
  const can = run.canAccept(offer.id);
  const status =
    offer.status === "accepted"
      ? "Accepted"
      : offer.status === "expired"
        ? "Expired"
        : can
          ? undefined
          : "Not available now";
  return (
    <div class="ww-offer">
      <div class="ww-offer__head">
        <strong>{t.title}</strong>
        <span class="ww-offer__difficulty">{t.difficulty}</span>
      </div>
      <p class="ww-offer__desc">{t.description}</p>
      <dl class="ww-offer__facts">
        <dt>EP</dt>
        <dd>{t.reward.ep}</dd>
        <dt>PP</dt>
        <dd>
          {t.reward.ppMin} to {t.reward.ppMax}
        </dd>
        <dt>Due</dt>
        <dd>{formatDeadline(offer.deadline)}</dd>
      </dl>
      {status ? (
        <span class="ww-offer__status">{status}</span>
      ) : (
        <button
          type="button"
          class="computer__button ww-offer__accept"
          onClick={() => {
            const a = run.accept(offer.id);
            if (a) props.onAccepted?.(a);
          }}
        >
          Accept
        </button>
      )}
    </div>
  );
}

/** The computer's Inbox app: messages newest first, each with its task offers. */
export function InboxApp({ run }: { readonly run: WorkWeekRun }): JSX.Element {
  useRun(run);
  const [open, setOpen] = useState<string | undefined>(run.inbox[0]?.id);
  const msg = run.inbox.find((m) => m.id === open);
  useEffect(() => {
    if (msg) run.markRead(msg.id);
  }, [msg?.id]);
  return (
    <div class="ww-inbox">
      <ul class="ww-inbox__list" aria-label="Messages">
        {run.inbox.length === 0 ? <li class="computer__note">No mail yet.</li> : null}
        {run.inbox.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              class={`ww-inbox__item${m.id === open ? " is-open" : ""}${m.read ? "" : " is-unread"}`}
              onClick={() => {
                setOpen(m.id);
              }}
            >
              <span class="ww-inbox__subject">{m.subject}</span>
              <span class="ww-inbox__meta">
                {m.sender} · {DAYS[m.day % 5]} {formatClock(minutesOf(m.at))}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div class="ww-inbox__body">
        {msg ? (
          <>
            <h3>{msg.subject}</h3>
            <p class="ww-inbox__meta">From {msg.sender}</p>
            <p>{msg.body}</p>
            {msg.offerIds.map((id) => {
              const o = run.offers.get(id);
              return o ? <OfferCard key={id} run={run} offer={o} /> : null;
            })}
          </>
        ) : (
          <p class="computer__note">Select a message.</p>
        )}
      </div>
    </div>
  );
}

/** "Active", "Solved", "Submitted, not solved", "Abandoned", "Expired" or "Done". */
export function attemptStatus(a: TaskAttempt): string {
  if (a.status === "active") return "Active";
  if (a.status === "abandoned") return "Abandoned";
  if (a.status === "expired") return "Expired";
  if (a.outcome === "solved") return "Solved";
  if (a.outcome === "failed") return "Submitted, not solved";
  if (a.trivia) {
    const right = a.trivia.questions.filter((q) => a.trivia?.answers[q.id] === q.correctChoiceId);
    return `Answered (${String(right.length)} of ${String(a.trivia.questions.length)} right)`;
  }
  return "Done";
}

/** What to do next for an active task. */
function objective(a: TaskAttempt, run: WorkWeekRun): string {
  const act = a.offer.task.activity;
  if (act.type === "talk" || act.type === "fetch") {
    const key = act.type === "talk" ? act.personKey : act.recipientKey;
    const coworker = run.files.setup.personBindings.find((b) => b.key === key)?.coworkerId;
    const person = run.files.setup.coworkerPlacements.find((c) => c.id === coworker)?.personId;
    const name = run.files.peopleBank.people.find((p) => p.id === person)?.name ?? key;
    const room = coworker ? run.roomOf(coworker) : undefined;
    const where = room ? ` in room ${room}` : "";
    return act.type === "talk"
      ? `Find ${name}${where} and confirm.`
      : `Fetch tasks arrive in Work Week 1.2 (${name}${where}).`;
  }
  return act.type === "trivia" ? "Answer the question." : "Solve the Sudoku.";
}

const STATUS_OPTIONS: readonly [StatusFilter, string][] = [
  ["all", "All"],
  ["open", "Open"],
  ["abandoned", "Abandoned"],
  ["completed", "Completed"],
];
const SORT_OPTIONS: readonly [TaskSort, string][] = [
  ["due", "Due time"],
  ["ep", "EP"],
  ["pp", "PP (max)"],
];
const TYPE_OPTIONS: readonly [TypeFilter, string][] = [
  ["all", "All types"],
  ...(Object.entries(TYPE_LABELS) as [TaskActivity["type"], string][]),
];

/** Task list with quick filters (status, type) and sort (due, EP, max PP). */
export function TasksList(props: {
  readonly run: WorkWeekRun;
  readonly onOpen: (attemptId: string) => void;
}): JSX.Element {
  const { run } = props;
  useRun(run);
  const [status, setStatus] = useState<StatusFilter>("open");
  const [type, setType] = useState<TypeFilter>("all");
  const [sort, setSort] = useState<TaskSort>("due");
  const all = [...run.attempts.values()];
  if (all.length === 0) {
    return <p class="computer__note">No tasks yet. Accept offers in Inbox or from coworkers.</p>;
  }
  const shown = arrangeTasks(all, status, type, sort);
  return (
    <div class="ww-tasklist">
      <div class="ww-tasks__bar" role="group" aria-label="Task filters">
        {STATUS_OPTIONS.map(([v, label]) => (
          <button
            key={v}
            type="button"
            class={`ww-chip${status === v ? " ww-chip--on" : ""}`}
            aria-pressed={status === v}
            onClick={() => {
              setStatus(v);
            }}
          >
            {label}
          </button>
        ))}
        <select
          aria-label="Task type"
          value={type}
          onChange={(e) => {
            setType(e.currentTarget.value as TypeFilter);
          }}
        >
          {TYPE_OPTIONS.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort tasks"
          value={sort}
          onChange={(e) => {
            setSort(e.currentTarget.value as TaskSort);
          }}
        >
          {SORT_OPTIONS.map(([v, label]) => (
            <option key={v} value={v}>
              Sort: {label}
            </option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? <p class="computer__note">No tasks match these filters.</p> : null}
      <ul class="ww-tasks">
        {shown.map((a) => (
          <TaskRow key={a.id} run={run} attempt={a} onOpen={props.onOpen} />
        ))}
      </ul>
    </div>
  );
}

function TaskRow(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
  readonly onOpen: (attemptId: string) => void;
}): JSX.Element {
  const { run, attempt: a } = props;
  const t = a.offer.task;
  const desk = a.trivia !== undefined || a.sudoku !== undefined;
  const fallback = a.offer.source === "mail" ? "Inbox" : "A coworker";
  const from = a.offer.origin !== undefined && a.offer.origin !== "" ? a.offer.origin : fallback;
  const accepted = `${dayName(WEEKDAYS[Math.floor(a.acceptedAt / 1440)] ?? "mon").slice(0, 3)} ${formatClock(a.acceptedAt % 1440)}`;
  return (
    <li class="ww-tasks__item">
      <div class="ww-tasks__head">
        <strong>{t.title}</strong>
        <span
          class="ww-label"
          style={{ color: STATUS_COLORS[a.status], borderColor: STATUS_COLORS[a.status] }}
        >
          {attemptStatus(a)}
        </span>
      </div>
      <span class="ww-tasks__meta">
        <span
          class="ww-tasks__diff"
          style={{
            color: DIFFICULTY_COLORS[t.difficulty],
            borderColor: DIFFICULTY_COLORS[t.difficulty],
          }}
        >
          {t.difficulty}
        </span>{" "}
        From {from} · accepted {accepted}
      </span>
      <span class="ww-tasks__meta">
        Due {formatDeadline(a.offer.deadline)}
        {a.status === "active" ? ` · ${formatTimeLeft(minutesLeft(a, run.now))} left` : ""}
      </span>
      {a.status === "active" ? <span class="ww-tasks__meta">{objective(a, run)}</span> : null}
      <div class="ww-tasks__foot">
        <span class="ww-tasks__meta">
          <strong>Rewards:</strong> {rewardText(a)}
        </span>
        {a.status === "active" && desk ? (
          <button
            type="button"
            class="computer__button"
            onClick={() => {
              props.onOpen(a.id);
            }}
          >
            Open
          </button>
        ) : null}
        <span
          class="ww-label"
          style={{
            color: TYPE_COLORS[t.activity.type],
            borderColor: TYPE_COLORS[t.activity.type],
          }}
        >
          {TYPE_LABELS[t.activity.type]}
        </span>
      </div>
    </li>
  );
}

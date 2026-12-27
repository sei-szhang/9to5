import type { JSX } from "preact";
import { AssistBar, type TaskHint } from "./AssistBar";
import { HintPopup, useTaskHint } from "./TaskHint";
import { ObjectiveList } from "./Objectives";
import { weekdayName } from "./Scorecard";
import { useEffect, useState } from "preact/hooks";
import { InviteCard } from "./Calendar";
import {
  arrangeTasks,
  groupTasks,
  type EpicTask,
  type EpicView,
  DIFFICULTY_COLORS,
  rewardText,
  minutesLeft,
  STATUS_COLORS,
  TYPE_COLORS,
  formatTimeLeft,
  TYPE_LABELS,
  SOCIAL_AXIS_INFO,
  DEFAULT_DIR,
  NO_FILTERS,
  type DifficultyFilter,
  type SortDir,
  type StatusFilter,
  type TaskActivity,
  type TaskFilters,
  type TaskSort,
  type TypeFilter,
  formatClock,
  formatDeadline,
  minutesOf,
  type InboxMessage,
  type Offer,
  type TaskAttempt,
  type WorkWeekRun,
  isMinigameType,
  rulesOf,
  typeLabel,
} from "../workweek";

import { askQuestion } from "./ask";
import { useRun } from "./ww-hooks";
export { PausedContext, useModalKeys, useRun } from "./ww-hooks";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

/** What a task's `unlock` reward asks for, where a task can be finished badly (SCR-330). */
const UNLOCK_NEEDS: Partial<Record<TaskAttempt["offer"]["task"]["activity"]["type"], string>> = {
  trivia: " (only with every answer right)",
  minigame: " (only when solved)",
};

/** "+4 Reputation", "+5 Vibe": what an offer adds to the run's standing (SCR-2250). */
export function standingRewards(run: WorkWeekRun, offer: Offer): string[] {
  const { reputation, capital } = offer.task.reward;
  const colors = capital && offer.npcId !== undefined ? run.socialColors(offer.npcId) : [];
  return [
    ...(reputation ? [`+${String(reputation)} Reputation`] : []),
    ...colors.map((a) => `+${String(capital)} ${SOCIAL_AXIS_INFO[a].label}`),
  ];
}

/** What an offer pays, in one line, for the interaction panel. */
export function offerRewards(run: WorkWeekRun, offer: Offer): string {
  const t = offer.task;
  const unlocks = run.access.rewardNames(t.reward.unlock);
  const standing = standingRewards(run, offer);
  // A favor pays nothing but Reputation and social capital (SCR-2250).
  const points = !offer.favor;
  return [
    ...(run.earnsEp && points ? [`${String(t.reward.ep)} EP`] : []),
    ...(points ? [`PP ${String(t.reward.ppMin)} to ${String(t.reward.ppMax)}`] : []),
    ...standing,
    ...(unlocks.length > 0
      ? [`Unlocks ${unlocks.join(", ")}${UNLOCK_NEEDS[t.activity.type] ?? ""}`]
      : []),
  ].join(" · ");
}

/** Title, objective, difficulty, exact EP, PP range and deadline, with Accept (WW1.1-02). */
export function OfferCard(props: {
  readonly run: WorkWeekRun;
  readonly offer: Offer;
  readonly onAccepted?: (attempt: TaskAttempt) => void;
  /** Opens a task's window: a repeatable minigame starts straight from its offer (SCR-650). */
  readonly onPlay?: ((attemptId: string) => void) | undefined;
}): JSX.Element {
  const { run, offer } = props;
  const t = offer.task;
  const unlocks = run.access.rewardNames(t.reward.unlock);
  const place = run.placeText(t);
  const opens = run.access.acceptText(t.id);
  const epic = run.files.taskBank.epics?.find((e) => e.id === t.epicId);
  return (
    <div class="ww-offer">
      <div class="ww-offer__head">
        <strong>{t.title}</strong>
        <span class="ww-offer__difficulty">{t.difficulty}</span>
      </div>
      {epic ? <p class="ww-offer__epic">Part of "{epic.name}"</p> : null}
      <p class="ww-offer__desc">{t.description}</p>
      <dl class="ww-offer__facts">
        {run.earnsEp ? (
          <>
            <dt>EP</dt>
            <dd>{t.reward.ep}</dd>
          </>
        ) : null}
        <dt>PP</dt>
        <dd>
          {t.reward.ppMin} to {t.reward.ppMax}
        </dd>
        <dt>Due</dt>
        <dd>{formatDeadline(offer.deadline)}</dd>
        {place ? (
          <>
            <dt>Where</dt>
            <dd>{place}</dd>
          </>
        ) : null}
        {unlocks.length > 0 ? (
          <>
            <dt>Unlocks</dt>
            <dd>
              {unlocks.join(", ")}
              {UNLOCK_NEEDS[t.activity.type]}
            </dd>
          </>
        ) : null}
      </dl>
      {opens ? <p class="ww-offer__opens">{opens}</p> : null}
      <OfferAction {...props} />
    </div>
  );
}

/** Why an offer cannot be accepted, or undefined when it can. */
function offerStatus(run: WorkWeekRun, offer: Offer, can: boolean): string | undefined {
  if (run.attempts.get(offer.id)?.status === "abandoned") return "Abandoned";
  if (offer.status === "accepted") return "Accepted";
  if (offer.status === "expired") return "Expired";
  if (can) return undefined;
  const waitingFor = run.missingRequirements(offer.task);
  return waitingFor.length > 0 ? `Requires ${waitingFor.join(", ")}` : "Not available now";
}

/** What can be done with an offer now: a button to press, or why there is none. */
export type OfferChoice =
  | { readonly label: string; readonly again?: boolean; readonly onPick: () => void }
  | { readonly status: string };

/**
 * Accept, or why it cannot be taken. A repeatable minigame says Play, opens its window at once
 * and offers Play again when finished (SCR-650).
 */
export function offerChoice(props: Parameters<typeof OfferCard>[0]): OfferChoice {
  const { run, offer, onPlay } = props;
  const t = offer.task;
  const quick = t.activity.type === "minigame" && t.activity.repeatable === true;
  const again = run.canReplay(offer.id);
  const playing = quick && run.attempts.get(offer.id)?.status === "active";
  if (onPlay && (again || playing)) {
    return {
      label: again ? "Play again" : run.underway(offer.id) ? "Resume" : "Open",
      again,
      onPick: () => {
        if (again) run.replay(offer.id);
        onPlay(offer.id);
      },
    };
  }
  const can = run.canAccept(offer.id);
  const status = offerStatus(run, offer, can);
  if (status) return { status };
  return {
    label: quick && onPlay ? "Play" : "Accept",
    onPick: () => {
      const a = run.accept(offer.id);
      if (!a) return;
      props.onAccepted?.(a);
      if (quick) onPlay?.(a.id);
    },
  };
}

/** The foot of an offer. */
function OfferAction(props: Parameters<typeof OfferCard>[0]): JSX.Element {
  const choice = offerChoice(props);
  if ("status" in choice) return <span class="ww-offer__status">{choice.status}</span>;
  return (
    <button
      type="button"
      class={`computer__button ${
        choice.label === "Accept" || choice.label === "Play"
          ? "ww-offer__accept"
          : choice.again
            ? "ui-button--again"
            : "ui-button--go"
      }`}
      onClick={choice.onPick}
    >
      {choice.label}
    </button>
  );
}

/** Whether a mail still has a button to press: an offer to take or play, or an invitation. */
export function mailNeedsAction(run: WorkWeekRun, m: InboxMessage): boolean {
  const offer = m.offerIds.some((id) => {
    const a = run.attempts.get(id);
    const act = a?.offer.task.activity;
    const playing = a?.status === "active" && act?.type === "minigame" && act.repeatable === true;
    return playing || run.canAccept(id);
  });
  return offer || (m.meetingId !== undefined && run.canAcceptMeeting(m.meetingId));
}

/**
 * The computer's Inbox app: messages newest first, each with its task offers. Nothing is open at
 * first, so the newest mail stays unread until picked. Earlier days are grayed, and a "!" marks
 * mail that still has something to do (SCR-780).
 */
export function InboxApp({
  run,
  onPlay,
}: {
  readonly run: WorkWeekRun;
  readonly onPlay?: (attemptId: string) => void;
}): JSX.Element {
  useRun(run);
  const [open, setOpen] = useState<string | undefined>(undefined);
  const today = Math.floor(run.now / 1440);
  const msg = run.inbox.find((m) => m.id === open);
  useEffect(() => {
    if (msg) run.markRead(msg.id);
  }, [msg?.id]);
  return (
    <div class="ww-inbox">
      <ul class="ww-inbox__list" aria-label="Messages">
        {run.inbox.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              class={`ww-inbox__item${m.id === open ? " is-open" : ""}${m.read ? "" : " is-unread"}${m.day < today ? " is-old" : ""}`}
              onClick={() => {
                setOpen(m.id);
              }}
            >
              <span class="ww-inbox__subject">{m.subject}</span>
              {mailNeedsAction(run, m) ? (
                <span class="ww-inbox__mark" role="img" aria-label="Needs action">
                  !
                </span>
              ) : null}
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
            <p class="ww-inbox__text">{msg.body}</p>
            {msg.offerIds.map((id) => {
              const o = run.offers.get(id);
              return o ? <OfferCard key={id} run={run} offer={o} onPlay={onPlay} /> : null;
            })}
            {msg.meetingId !== undefined ? (
              <MailInvite run={run} meetingId={msg.meetingId} />
            ) : null}
          </>
        ) : (
          <p class="computer__note">Select a message.</p>
        )}
      </div>
    </div>
  );
}

/** The meeting an invitation points to, with Accept and Decline until it can no longer be taken. */
function MailInvite(props: {
  readonly run: WorkWeekRun;
  readonly meetingId: string;
}): JSX.Element | null {
  const { run, meetingId } = props;
  const entry = run.meetingEntry(meetingId);
  return entry ? (
    <InviteCard
      run={run}
      entry={entry}
      onRespond={(accept) => run.respondToInvitation(meetingId, accept)}
    />
  ) : null;
}

/** A task's status: Open, Done or Abandoned, which also covers one that ran out (SCR-1780). */
export function attemptStatus(a: TaskAttempt): string {
  if (a.status === "active") return "Open";
  return a.status === "completed" ? "Done" : "Abandoned";
}

/** The name of the NPC a person binding points at (else the key itself). */
function personName(run: WorkWeekRun, key: string): { name: string; npc: string | undefined } {
  const npc = run.files.setup.personBindings.find((b) => b.key === key)?.npcId;
  const person = run.files.setup.npcPlacements.find((c) => c.id === npc)?.personId;
  return { name: run.files.peopleBank.people.find((p) => p.id === person)?.name ?? key, npc };
}

/** "Take it to ...": the recipient is a room or a person. */
function recipientText(run: WorkWeekRun, key: string): string {
  const room = run.files.setup.roomBindings.find((b) => b.key === key);
  if (room) return `room ${run.roomLabel(room.floorId, room.spaceId) ?? key}`;
  const { name, npc } = personName(run, key);
  const label = npc ? run.roomOf(npc) : undefined;
  return label ? `${name} in room ${label}` : name;
}

/** What to do next for an active task. */
function objective(a: TaskAttempt, run: WorkWeekRun): string {
  const act = a.offer.task.activity;
  if (act.type === "talk") return `Find ${recipientText(run, act.personKey)} and confirm.`;
  if (act.type === "fetch") {
    const target = `Take it to ${recipientText(run, act.recipientKey)}.`;
    if (a.carrying) return `You have the ${act.itemLabel}. ${target}`;
    return `Find the ${act.itemLabel} (${run.pickupLabel(act.pickupKey) ?? "pickup"}). ${target}`;
  }
  if (act.type === "trivia") return "Answer the question.";
  return isMinigameType(act.gameType) ? rulesOf(act.gameType).instruction : "Solve the Sudoku.";
}

const STATUS_OPTIONS: readonly [StatusFilter, string][] = [
  ["open", "Open"],
  ["completed", "Done"],
  ["abandoned", "Abandoned"],
  ["all", "All"],
];
const TYPE_OPTIONS: readonly [TypeFilter, string][] = [
  ["all", "All types"],
  ...(Object.entries(TYPE_LABELS) as [TaskActivity["type"], string][]),
];
const DIFFICULTY_OPTIONS: readonly [DifficultyFilter, string][] = [
  ["all", "Any difficulty"],
  ["easy", "Easy"],
  ["medium", "Medium"],
  ["hard", "Hard"],
  ["extreme", "Extreme"],
];
const COLUMNS: readonly [TaskSort, string][] = [
  ["task", "Task"],
  ["type", "Type"],
  ["difficulty", "Difficulty"],
  ["ep", "EP"],
  ["pp", "PP"],
  ["status", "Status"],
  ["due", "Due"],
];

/** The task table's columns: EP only where the run pays it (SCR-1962). */
const columns = (paysEp: boolean): readonly [TaskSort, string][] =>
  paysEp ? COLUMNS : COLUMNS.filter(([key]) => key !== "ep");

/**
 * Above the task table: the day's objectives, with auto play and Hint at the right of their
 * heading (SCR-1783).
 */
function TaskListTop(props: {
  readonly run: WorkWeekRun;
  readonly onHint: (hint: TaskHint) => void;
}): JSX.Element {
  const { run } = props;
  const day = Math.floor(run.now / 1440);
  const report = run.dayReport(day);
  return (
    <section class="ww-objectives" aria-label="Today's objectives">
      <div class="ww-objectives__head">
        {report ? <h3 class="ww-cal__heading">{weekdayName(day)} objectives</h3> : null}
        <AssistBar run={run} onHint={props.onHint} />
      </div>
      {report ? (
        <>
          <ObjectiveList report={report} view="progress" />
          <hr class="ww-objectives__rule" />
        </>
      ) : null}
    </section>
  );
}

/**
 * Task table: click a column header to sort (again to reverse), quick filters for status, type,
 * difficulty and text. Open tasks come first, soonest due first, until the player chooses.
 */
export function TasksList(props: {
  readonly run: WorkWeekRun;
  readonly onOpen: (attemptId: string) => void;
}): JSX.Element {
  const { run } = props;
  useRun(run);
  const [filters, setFilters] = useState<TaskFilters>({ ...NO_FILTERS, status: "open" });
  const [sort, setSort] = useState<{ key: TaskSort; dir: SortDir }>({ key: "due", dir: "asc" });
  const all = [...run.attempts.values()];
  const folds = useFolds(run);
  const hint = useTaskHint(() => {
    setFilters({ ...NO_FILTERS, status: "open" });
  });
  const today = (
    <>
      <TaskListTop run={run} onHint={hint.give} />
      {hint.popup === undefined ? null : <HintPopup text={hint.popup} onClose={hint.dismiss} />}
    </>
  );
  if (all.length === 0) return today;
  const shown = arrangeTasks(all, filters, sort.key, sort.dir);
  const groups = groupTasks(all, shown, run.epics(), filters);
  const set = (patch: Partial<TaskFilters>): void => {
    setFilters({ ...filters, ...patch });
  };
  const choose = (key: TaskSort): void => {
    setSort(
      sort.key === key
        ? { key, dir: sort.dir === "asc" ? "desc" : "asc" }
        : { key, dir: DEFAULT_DIR[key] },
    );
  };
  return (
    <div class="ww-tasklist" ref={hint.list}>
      {today}
      <TaskFilterBar filters={filters} set={set} />
      {groups.length === 0 ? <p class="computer__note">No tasks match these filters.</p> : null}
      {groups.length > 0 ? (
        <TaskTable
          run={run}
          groups={groups}
          sort={sort}
          onSort={choose}
          onOpen={props.onOpen}
          hinted={hint.ids}
          folds={folds}
        />
      ) : null}
    </div>
  );
}

/** The table itself: the column heads that sort it, then tasks and epics. */
function TaskTable(props: {
  readonly run: WorkWeekRun;
  readonly groups: ReturnType<typeof groupTasks>;
  readonly sort: { readonly key: TaskSort; readonly dir: SortDir };
  readonly onSort: (key: TaskSort) => void;
  readonly onOpen: (attemptId: string) => void;
  readonly hinted: ReadonlySet<string>;
  readonly folds: Folds;
}): JSX.Element {
  const { run, sort, hinted, folds } = props;
  return (
    <table class="ww-table">
      <thead>
        <tr>
          {columns(run.earnsEp).map(([key, label]) => {
            const on = sort.key === key;
            return (
              <th
                key={key}
                scope="col"
                class={key === "ep" || key === "pp" ? "ww-table__num" : undefined}
                aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
              >
                <button
                  type="button"
                  class={`ww-table__sort${on ? " is-on" : ""}`}
                  onClick={() => {
                    props.onSort(key);
                  }}
                >
                  {label}
                  <span aria-hidden="true">{on ? (sort.dir === "asc" ? " ▲" : " ▼") : ""}</span>
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      {props.groups.map((g) =>
        g.kind === "task" ? (
          <tbody key={g.attempt.id}>
            <TaskRow run={run} attempt={g.attempt} onOpen={props.onOpen} hinted={hinted} />
          </tbody>
        ) : (
          <EpicRows
            key={g.view.epic.id}
            run={run}
            group={g}
            onOpen={props.onOpen}
            hinted={hinted}
            folds={folds}
          />
        ),
      )}
    </table>
  );
}

/** The epics folded shut in each run, kept while the run lasts. */
const folded = new WeakMap<WorkWeekRun, Set<string>>();

/** Which epics are folded shut, and the way to fold one (SCR-1780). */
interface Folds {
  readonly has: (epicId: string) => boolean;
  readonly toggle: (epicId: string) => void;
}

function useFolds(run: WorkWeekRun): Folds {
  const [, redraw] = useState(0);
  const set = folded.get(run) ?? new Set<string>();
  folded.set(run, set);
  return {
    has: (id) => set.has(id),
    toggle: (id) => {
      if (!set.delete(id)) set.add(id);
      redraw((n) => n + 1);
    },
  };
}

/** An epic's heading and, unless folded shut, its tasks. A hint about one of them opens it. */
function EpicRows(props: {
  readonly run: WorkWeekRun;
  readonly group: Extract<ReturnType<typeof groupTasks>[number], { kind: "epic" }>;
  readonly onOpen: (attemptId: string) => void;
  readonly hinted: ReadonlySet<string>;
  readonly folds: Folds;
}): JSX.Element {
  const { run, group: g, hinted, folds } = props;
  const id = g.view.epic.id;
  const about =
    g.attempts.some((a) => a.status === "active" && hinted.has(a.id)) ||
    g.upcoming.some((t) => hinted.has(t.task.id));
  const open = about || !folds.has(id);
  return (
    <tbody class="ww-epic" data-epic={id}>
      <EpicHeader
        run={run}
        view={g.view}
        open={open}
        onToggle={() => {
          folds.toggle(id);
        }}
      />
      {open
        ? g.attempts.map((a) => (
            <TaskRow key={a.id} run={run} attempt={a} onOpen={props.onOpen} hinted={hinted} />
          ))
        : null}
      {open
        ? g.upcoming.map((t) => (
            <UpcomingRow
              key={t.task.id}
              item={t}
              hinted={hinted.has(t.task.id)}
              paysEp={run.earnsEp}
            />
          ))
        : null}
    </tbody>
  );
}

/** The epic's heading row: name, description, progress and what finishing it pays. */
function EpicHeader(props: {
  readonly run: WorkWeekRun;
  readonly view: EpicView;
  readonly open: boolean;
  readonly onToggle: () => void;
}): JSX.Element {
  const { epic, tasks, done, stillLocked } = props.view;
  const reward = epic.reward;
  const unlocks = props.run.access.rewardNames(reward?.unlock);
  const complete = done === tasks.length;
  return (
    <tr class="ww-epic__head">
      <th scope="rowgroup" colSpan={columns(props.run.earnsEp).length}>
        <div class="ww-table__task">
          <button
            type="button"
            class="ww-epic__fold"
            aria-expanded={props.open}
            onClick={props.onToggle}
          >
            <span aria-hidden="true">{props.open ? "▾ " : "▸ "}</span>
            <strong>{epic.name}</strong>
          </button>
          <span class="ww-epic__progress">
            {done} of {tasks.length} done
          </span>
          <progress max={tasks.length} value={done} aria-label={`${epic.name} progress`} />
          <span class="ww-tasks__meta">{epic.description}</span>
          {reward ? (
            <span class="ww-tasks__meta">
              {complete ? "Epic reward earned" : "Epic reward"}:{" "}
              {props.run.earnsEp ? `EP ${String(reward.ep)} · ` : ""}PP {reward.pp}
              {unlocks.length > 0 ? ` · unlocks ${unlocks.join(", ")}` : ""}
            </span>
          ) : null}
          {stillLocked.length > 0 && !complete ? (
            <span class="ww-tasks__meta" data-testid="epic-locked">
              Still locked after a missed unlock: {stillLocked.join(", ")}. Later tasks may be out
              of reach.
            </span>
          ) : null}
        </div>
      </th>
    </tr>
  );
}

/** A task of a started epic that the player has not accepted yet. */
function UpcomingRow(props: {
  readonly item: EpicTask;
  readonly hinted: boolean;
  readonly paysEp: boolean;
}): JSX.Element {
  const { task: t, state, waitingFor, next } = props.item;
  return (
    <tr
      class={`ww-table__row ww-epic__next${props.hinted ? " is-hinted" : ""}`}
      data-epic-task={t.id}
      data-status={state}
    >
      <th scope="row">
        <div class="ww-table__task">
          <strong>{t.title}</strong>
          <span class="ww-tasks__meta">
            {state === "locked" ? `Requires ${waitingFor.join(", ")}` : `${next}.`}
          </span>
        </div>
      </th>
      <td>{typeLabel(t.activity)}</td>
      <td>
        <span class="ww-tasks__diff">{t.difficulty}</span>
      </td>
      {props.paysEp ? <td class="ww-table__num">{t.reward.ep}</td> : null}
      <td class="ww-table__num">{t.reward.ppMax}</td>
      <td>Open</td>
      <td />
    </tr>
  );
}

function TaskFilterBar(props: {
  readonly filters: TaskFilters;
  readonly set: (patch: Partial<TaskFilters>) => void;
}): JSX.Element {
  const { filters, set } = props;
  return (
    <div class="ww-tasks__bar" role="group" aria-label="Task filters">
      {STATUS_OPTIONS.map(([v, label]) => (
        <button
          key={v}
          type="button"
          class={`ww-chip${filters.status === v ? " ww-chip--on" : ""}`}
          aria-pressed={filters.status === v}
          onClick={() => {
            set({ status: v });
          }}
        >
          {label}
        </button>
      ))}
      <select
        aria-label="Task type"
        value={filters.type}
        onChange={(e) => {
          set({ type: e.currentTarget.value as TypeFilter });
        }}
      >
        {TYPE_OPTIONS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <select
        aria-label="Task difficulty"
        value={filters.difficulty}
        onChange={(e) => {
          set({ difficulty: e.currentTarget.value as DifficultyFilter });
        }}
      >
        {DIFFICULTY_OPTIONS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
      <input
        type="search"
        class="ww-tasks__search"
        aria-label="Search tasks"
        placeholder="Search"
        value={filters.text}
        onKeyDown={(e) => {
          // Typing must not trigger game hotkeys (T closes this panel).
          e.stopPropagation();
        }}
        onInput={(e) => {
          set({ text: e.currentTarget.value });
        }}
      />
    </div>
  );
}

/** The way into an active quiz or game from its row. */
function OpenTask({
  run,
  attempt: a,
  onOpen,
}: Omit<Parameters<typeof TaskRow>[0], "hinted">): JSX.Element {
  // A quiz is asked right over the list; elsewhere the row opens its window, which says where.
  const askHere = a.trivia !== undefined && run.placeToGo(a) === undefined;
  return (
    <button
      type="button"
      class="computer__button"
      onClick={() => {
        if (askHere) askQuestion({ kind: "trivia", attemptId: a.id });
        else onOpen(a.id);
      }}
    >
      {askHere ? "Start" : "Open"}
    </button>
  );
}

/** A task's row: it flashes while a hint is about it and it is still open (SCR-1563). */
function rowClass(a: TaskAttempt, hinted: ReadonlySet<string>): string {
  return `ww-table__row${a.status === "active" && hinted.has(a.id) ? " is-hinted" : ""}`;
}

function TaskRow(props: {
  readonly run: WorkWeekRun;
  readonly attempt: TaskAttempt;
  readonly onOpen: (attemptId: string) => void;
  /** The rows a hint is about: an open one among them flashes (SCR-1563). */
  readonly hinted: ReadonlySet<string>;
}): JSX.Element {
  const { run, attempt: a } = props;
  const t = a.offer.task;
  const unlocks = run.access.rewardNames(t.reward.unlock);
  const desk = a.trivia !== undefined || a.sudoku !== undefined || a.game !== undefined;
  const fallback = a.offer.source === "mail" ? run.words.apps.inbox : "An NPC";
  const from = a.offer.origin !== undefined && a.offer.origin !== "" ? a.offer.origin : fallback;
  const pp = rewardText(a).split(" · PP ")[1] ?? "";
  const color = (c: string): { color: string; borderColor: string } => {
    const lifted = `color-mix(in srgb, ${c}, white var(--label-lift))`;
    return { color: lifted, borderColor: lifted };
  };
  return (
    <tr class={rowClass(a, props.hinted)} data-task={a.id} data-status={a.status}>
      <th scope="row">
        <div class="ww-table__task">
          <strong>{t.title}</strong>
          <span class="ww-tasks__meta">From {from}</span>
          {a.status === "active" ? <span class="ww-tasks__meta">{objective(a, run)}</span> : null}
          {unlocks.length > 0 ? (
            <span class="ww-tasks__meta">
              {a.status !== "completed"
                ? "Unlocks"
                : a.quality === 1
                  ? "Unlocked"
                  : "Did not unlock"}{" "}
              {unlocks.join(", ")}
            </span>
          ) : null}
          {a.status === "active" && desk ? <OpenTask {...props} /> : null}
        </div>
      </th>
      <td>
        <span class="ww-label" style={color(TYPE_COLORS[t.activity.type])}>
          {typeLabel(t.activity)}
        </span>
      </td>
      <td>
        <span class="ww-tasks__diff" style={color(DIFFICULTY_COLORS[t.difficulty])}>
          {t.difficulty}
        </span>
      </td>
      {run.earnsEp ? <td class="ww-table__num">{t.reward.ep}</td> : null}
      <td class="ww-table__num">{pp}</td>
      <td>
        <span class="ww-label" style={color(STATUS_COLORS[a.status])}>
          {attemptStatus(a)}
        </span>
      </td>
      <td>
        {formatDeadline(a.offer.deadline)}
        {a.status === "active" ? (
          <span class="ww-tasks__meta">{formatTimeLeft(minutesLeft(a, run.now))} left</span>
        ) : null}
      </td>
    </tr>
  );
}

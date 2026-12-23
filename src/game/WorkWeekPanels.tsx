import { CountBar } from "./CountBar";
import { InviteCard } from "./Calendar";
import type { ComponentChildren, JSX } from "preact";
import { useContext, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  boxShape,
  isPractice,
  isFilled,
  setCell,
  type Board,
  type ColleagueView,
  swatchBackground,
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  type DialogueLine,
  type ReputationGate,
  type SocialAward,
  type TaskAttempt,
  type WorkWeekRun,
  type DialoguePrompt,
  type AskedSocialQuestion,
} from "../workweek";
import { Character } from "./Character";
import { Clock, TimeUp } from "./minigames/Clock";
import { GameResult, Minigame } from "./minigames/Minigame";
import { useGameSound } from "./sound/context";
import { GameWords, useBacking } from "./minigames/looks";
import { HelpButton } from "./HelpButton";
import { weekdayName } from "./Scorecard";
import { BelowMinimumLine } from "./BelowMinimumLine";
import { OfferCard, PausedContext, attemptStatus, useModalKeys, useRun } from "./WorkWeekUi";
import { CloseButton, ZoomImage } from "../ui";

const BADGE_TEXT = {
  ambient: "Chat",
  conversation: "Work talk",
  task: "Task offer",
  meeting: "Meeting invite",
} as const;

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

export { HelpButton };

/** A modal panel in the computer's style. */
export function Panel(props: {
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ComponentChildren;
  readonly actions?: JSX.Element | null;
  /** Look of the window: a person talking, or a task. */
  readonly theme: "person" | "task";
  /** Fills the window (minigames). */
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
            <CloseButton onClose={props.onClose} />
          </span>
        </div>
        <div class="ww-panel__body">{props.children}</div>
      </div>
    </div>
  );
}

/** A picture on a wall or floor, up close with its words (SCR-550). */
export function PicturePanel(props: {
  readonly run: WorkWeekRun;
  readonly pictureId: string;
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly onClose: () => void;
}): JSX.Element | null {
  const view = props.run.picture(props.pictureId);
  if (!view) return null;
  const url = props.images?.get(view.imageId);
  return (
    <Panel title={view.title} onClose={props.onClose} theme="task">
      <div class="ww-picture" data-testid="picture-panel">
        {url === undefined ? null : (
          <ZoomImage imageClass="ww-picture__image" src={url} alt={view.title} />
        )}
        <p class="ww-picture__text">{view.text}</p>
      </div>
    </Panel>
  );
}

/** A collectible just picked up (SCR-1071): a first-ever find stands out from a refind. */
export function CollectiblePanel(props: {
  readonly run: WorkWeekRun;
  readonly id: string;
  readonly first: boolean;
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly onClose: () => void;
}): JSX.Element | null {
  const find = props.run.findOf(props.id, props.first);
  if (!find) return null;
  const url = props.images?.get(find.item.imageId);
  return (
    <Panel title={find.item.name} onClose={props.onClose} theme="task">
      <div
        class={`collect-find${find.first ? " collect-find--first" : ""}`}
        data-testid="find-panel"
      >
        <p class="collect-find__tag">{find.first ? "✨ New find!" : "Found again"}</p>
        {url === undefined ? null : <img class="collect-find__image" src={url} alt="" />}
        <p class="collect-find__text">{find.item.flavor}</p>
        <CountBar label={find.set} value={find.got} total={find.total} />
      </div>
    </Panel>
  );
}

/** The colleague's portrait with name and title, as on the character sheet (SCR-303). */
function PersonHeader({ view }: { readonly view: ColleagueView }): JSX.Element {
  return (
    <div class="ww-person" data-testid="person-header">
      <Character look={view.look} size={64} label={`Portrait of ${view.name}`} />
      <div class="ww-person__who">
        <strong class="ww-person__name">{view.name}</strong>
        <span>{view.title}</span>
        <span class="ww-person__kind">
          <span
            class="ww-person__swatch"
            style={{ background: swatchBackground(view.personality) }}
          />
          {view.personality.label}
        </span>
      </div>
      <span class={`ww-badge ww-badge--${view.badge}`}>{BADGE_TEXT[view.badge]}</span>
    </div>
  );
}

/**
 * A Reputation requirement (SCR-302): the bar with the accepted side colored, a YOU tick above
 * it and a REQ tick below it for each limit.
 */
function ReputationBar(props: {
  readonly run: WorkWeekRun;
  readonly gate: ReputationGate;
}): JSX.Element {
  const { gate, run } = props;
  const { min: lo, max: hi } = run.files.rules.reputation;
  const at = (v: number): number => Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100));
  const you = Math.round(run.reputation);
  const reqs = [
    ...(gate.min !== undefined ? [{ v: gate.min, word: "or more" }] : []),
    ...(gate.max !== undefined ? [{ v: gate.max, word: "or less" }] : []),
  ];
  const from = at(gate.min ?? lo);
  const to = at(gate.max ?? hi);
  // Shifting a label by its own share of the bar keeps it inside at both ends.
  const place = (v: number): { left: string; transform: string } => ({
    left: `${String(at(v))}%`,
    transform: `translateX(-${String(at(v))}%)`,
  });
  return (
    <div class="ww-repgate" data-testid="rep-gate" data-met={gate.met ? "yes" : "no"}>
      <p class="ww-repgate__title">
        <strong>
          Reputation needed for {gate.day === "Today" ? "today's" : `${gate.day}'s`} {gate.what}
        </strong>{" "}
        <span class={gate.met ? "ww-repgate__met" : "ww-repgate__unmet"}>
          {gate.met ? "✓ You qualify" : "✗ Not yet"}
        </span>
      </p>
      <div class="ww-repgate__marks">
        <span class="ww-repgate__label" style={place(you)} data-testid="rep-you">
          YOU {you}
        </span>
      </div>
      <div class="ww-repgate__track">
        <span
          class="ww-repgate__zone"
          style={{ left: `${String(from)}%`, width: `${String(Math.max(0, to - from))}%` }}
        />
        {reqs.map((r) => (
          <span key={r.word} class="ww-repgate__tick ww-repgate__tick--req" style={place(r.v)} />
        ))}
        <span class="ww-repgate__tick ww-repgate__tick--you" style={place(you)} />
        <span
          class="statbar__min"
          title={`Minimum ${String(run.minReputation)}`}
          style={{ left: `${String(at(run.minReputation))}%` }}
        />
      </div>
      <div class="ww-repgate__marks">
        {reqs.map((r) => (
          <span key={r.word} class="ww-repgate__label" style={place(r.v)} data-testid="rep-req">
            REQ {r.v} {r.word}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Talking to a colleague (WW1.1-03, WW1.1-05): the availability badge with its text, the
 * personality label beside its color, an ambient line, today's work conversation or task offer,
 * and a separate Confirm for an active talk task.
 */
export function ColleaguePanel(props: {
  readonly run: WorkWeekRun;
  readonly colleagueId: string;
  readonly onClose: () => void;
  /** Opens a task's window, from the "Start now" button. */
  readonly onStart: (attemptId: string) => void;
  /** An LLM is connected: social capital comes from chat, not the Test button (SCR-090). */
  readonly llmOn?: boolean;
}): JSX.Element | null {
  const { run, colleagueId } = props;
  useRun(run);
  const [ambient] = useState<DialogueLine | undefined>(() => run.nextAmbient(colleagueId));
  const [reply, setReply] = useState<ReturnType<WorkWeekRun["answerPrompt"]>>();
  const [talkEp, setTalkEp] = useState(0);
  const view = run.view(colleagueId);
  if (!view) return null;
  return (
    <Panel title={view.name} onClose={props.onClose} theme="person">
      <PersonHeader view={view} />
      {ambient ? <p class="ww-line">“{ambient.text}”</p> : null}
      <PersonTasks run={run} view={view} />
      {run.chainHints(colleagueId).map((hint) => (
        <p key={hint} class="ww-gatehint" data-testid="chain-hint">
          {hint}
        </p>
      ))}
      {view.prompt && !reply ? (
        <WorkTalkPrompt
          run={run}
          view={view}
          onAnswer={(r) => {
            setTalkEp(view.conversationEp ?? 0);
            setReply(r);
          }}
        />
      ) : null}
      {reply ? (
        <p class="ww-line">
          “{reply.line?.text ?? "Thanks."}”{" "}
          <span class="ww-delta" data-testid="prompt-result">
            {reply.won ? "Paid off" : "Backfired"}: Reputation {signed(reply.delta)} (
            {reply.percent}% chance)
          </span>{" "}
          <span class="ww-delta" data-testid="talk-ep">
            +{talkEp} EP
          </span>
        </p>
      ) : null}
      {reply?.access ? (
        <p class="ww-unlock" data-testid="unlock-result">
          {reply.access}
        </p>
      ) : null}
      <BelowMinimumLine run={run} action="Close this to see the day results." />
      {view.gate ? <ReputationBar run={run} gate={view.gate} /> : null}
      {view.gateHint ? (
        <p class="ww-gatehint" data-testid="gate-hint">
          {view.gateHint}
        </p>
      ) : null}
      {view.offer ? <OfferCard run={run} offer={view.offer} onPlay={props.onStart} /> : null}
      <StartableTasks run={run} colleagueId={colleagueId} onStart={props.onStart} />
      {view.meetingOffer ? (
        <InviteCard
          run={run}
          entry={view.meetingOffer}
          onRespond={(accept) => run.respondToMeetingOffer(colleagueId, accept)}
        />
      ) : null}
      <SocialPanel
        key={colleagueId}
        run={run}
        colleagueId={colleagueId}
        name={view.name}
        llmOn={props.llmOn === true}
      />
    </Panel>
  );
}

/** Active tasks this colleague can finish (a talk, a delivery), and what finishing them unlocked. */
function PersonTasks(props: {
  readonly run: WorkWeekRun;
  readonly view: ColleagueView;
}): JSX.Element {
  const { run, view } = props;
  const [finished, setFinished] = useState<readonly TaskAttempt[]>([]);
  return (
    <>
      {view.talkTasks.map((a) => (
        <div key={a.id} class="ww-offer">
          <strong>{a.offer.task.title}</strong>
          <p class="ww-offer__desc">{a.offer.task.description}</p>
          <button
            type="button"
            class="computer__button"
            onClick={() => {
              if (run.confirmTalk(a.id)) setFinished([a]);
            }}
          >
            Confirm the handoff
          </button>
        </div>
      ))}
      {view.turnInTasks.map((a) => (
        <div key={a.id} class="ww-offer">
          <strong>{a.offer.task.title}</strong>
          <p class="ww-offer__desc">You are carrying: {run.itemLabel(a) ?? "the item"}.</p>
          <button
            type="button"
            class="computer__button"
            data-testid="turn-in"
            onClick={() => {
              setFinished(run.turnIn(view.placement.id));
            }}
          >
            Hand over the {run.itemLabel(a) ?? "item"}
          </button>
        </div>
      ))}
      {finished.map((a) => (
        <UnlockLine key={a.id} run={run} attempt={a} />
      ))}
    </>
  );
}

/** A work talk: the question, three answers with both outcomes, and the Help button. */
function WorkTalkPrompt(props: {
  readonly run: WorkWeekRun;
  readonly view: ColleagueView;
  readonly onAnswer: (r: ReturnType<WorkWeekRun["answerPrompt"]>) => void;
}): JSX.Element | null {
  const { run, view } = props;
  if (!view.prompt) return null;
  const colleagueId = view.placement.id;
  return (
    <div class="ww-prompt">
      <p>
        <strong>Work talk:</strong> {view.prompt.question}
      </p>
      <p class="ww-tasks__meta" data-testid="talk-reward">
        Answering earns {view.conversationEp ?? 0} EP. Bars show the chance to gain or lose
        Reputation.
      </p>
      {view.prompt.choices.map((c, i) => {
        const win = view.promptOdds[c.id] ?? c.reward.percent;
        return (
          <button
            key={c.id}
            type="button"
            class="computer__button ww-choice"
            data-testid={`prompt-choice-${c.id}`}
            onClick={() => {
              props.onAnswer(run.answerPrompt(colleagueId, c.id));
            }}
          >
            <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
            <NoticedNote choice={c} />
            <OddsBar gain={c.reward.reputation} loss={c.penalty.reputation} win={win} />
          </button>
        );
      })}
      <InsightHint prompt={view.prompt} />
      <HelpButton
        run={run}
        active={!view.promptHelped}
        effect="Raises the chance of the good outcome of every answer by a random amount."
        onConfirm={() => run.helpPrompt(colleagueId)}
      />
    </div>
  );
}

/** Marks an answer the player found out by looking around (SCR-1063). */
export function NoticedNote(props: {
  readonly choice: DialoguePrompt["choices"][number];
}): JSX.Element | null {
  if (props.choice.pictureId === undefined) return null;
  return (
    <span class="ww-noticed" data-testid="noticed">
      👁 You noticed this
    </span>
  );
}

/** Says that looking around would give another answer, until it has (SCR-1063). */
export function InsightHint({ prompt }: { readonly prompt: DialoguePrompt }): JSX.Element | null {
  const { insight, choices } = prompt;
  if (!insight || choices.some((c) => c.id === insight.id)) return null;
  return (
    <p class="ww-gatehint" data-testid="insight-hint">
      👁 A look around the building could give you a better answer.
    </p>
  );
}

/** One answer's stakes at a glance: what it can gain and lose, and how likely each is. */
function OddsBar(props: {
  readonly gain: number;
  readonly loss: number;
  readonly win: number;
}): JSX.Element {
  const { gain, loss, win } = props;
  const lose = 100 - win;
  return (
    <span class="ww-odds">
      <span class="visually-hidden">
        Reputation {signed(gain)} ({win}% chance) or {signed(loss)} ({lose}% chance)
      </span>
      <b class="ww-odds__amt ww-odds__win" aria-hidden="true">
        ▲ {signed(gain)}
      </b>
      <span class="ww-odds__bar" aria-hidden="true">
        <span class="ww-odds__chance--win" style={{ width: `${String(win)}%` }}>
          {win}%
        </span>
        <span class="ww-odds__chance--lose">{lose}%</span>
      </span>
      <b class="ww-odds__amt ww-odds__lose" aria-hidden="true">
        {signed(loss)} ▼
      </b>
    </span>
  );
}

/**
 * Tasks this colleague gave that can be played right here (SCR-641): a quiz or a minigame starts
 * from the dialog; one played at an object says where to go instead.
 */
function StartableTasks(props: {
  readonly run: WorkWeekRun;
  readonly colleagueId: string;
  readonly onStart: (attemptId: string) => void;
}): JSX.Element {
  const { run } = props;
  return (
    <>
      {run.startableFrom(props.colleagueId).map((a) => {
        const goTo = run.placeToGo(a);
        return (
          <div key={a.id} class="ww-offer" data-testid="accepted-task">
            <strong>Accepted: {a.offer.task.title}</strong>
            {goTo === undefined ? (
              <button
                type="button"
                class="computer__button ww-offer__accept"
                data-testid="start-task"
                onClick={() => {
                  props.onStart(a.id);
                }}
              >
                {run.underway(a.id) ? "Resume" : "Start now"}
              </button>
            ) : (
              <p class="ww-place">This task is done {goTo}. Go there and use it (marked "?").</p>
            )}
          </div>
        );
      })}
    </>
  );
}

/**
 * Social capital with this colleague (SCR-090): the award counter (up to three circles), and
 * without an LLM the "Test social interaction" button, which asks a question from the social
 * question bank (SCR-160); the chosen answer rolls the award and the table shows the result (SCR-1193).
 */
function SocialPanel(props: {
  readonly run: WorkWeekRun;
  readonly colleagueId: string;
  readonly name: string;
  readonly llmOn: boolean;
}): JSX.Element {
  const { run, colleagueId } = props;
  const count = run.socialCount(colleagueId);
  const cap = run.socialCap;
  const left = cap - count;
  const rolls = run.socialAwards.filter((a) => a.colleagueId === colleagueId);
  const [asking, setAsking] = useState(false);
  // The question just answered stays on screen with the pick marked, as a quiz question does.
  const [answered, setAnswered] = useState<{
    readonly question: AskedSocialQuestion["question"];
    readonly pick: string;
  }>();
  const asked = run.socialQuestion(colleagueId);
  const live = asking ? asked?.question : undefined;
  const shown = live ?? answered?.question;
  return (
    <section class="ww-social" aria-label="Social capital" data-testid="social-panel">
      <p class="ww-social__head">
        <strong>Social capital</strong>{" "}
        <span class="ww-social__dots" aria-label={`${String(count)} of ${String(cap)}`}>
          {Array.from({ length: cap }, (_, i) => (
            <span key={i} class={`ww-social__dot${i < count ? " is-on" : ""}`} />
          ))}
        </span>{" "}
        <span data-testid="social-count">
          {left > 0
            ? `${String(left)} of ${String(cap)} questions left this run`
            : "No more questions this run"}
        </span>
      </p>
      {props.llmOn ? <ChatHint run={run} colleagueId={colleagueId} name={props.name} /> : null}
      {shown ? (
        <div data-testid={live ? "social-question" : "social-answered"}>
          <ChoiceQuestion
            question={shown.question}
            choices={shown.answers.map((a, i) => ({
              id: a.id,
              text: a.text,
              mark: !live && a.id === answered?.pick ? "is-chosen" : "",
              disabled: !live,
              testId: `social-answer-${String(i)}`,
              onPick: () => {
                run.testSocial(colleagueId, i);
                setAnswered({ question: shown, pick: a.id });
                setAsking(false);
              },
            }))}
          />
        </div>
      ) : null}
      {live ? null : <SocialReply text={run.socialReply(colleagueId)} />}
      {live ? null : (
        <button
          type="button"
          class="computer__button"
          data-testid="social-test"
          disabled={left <= 0}
          onClick={() => {
            setAsking(true);
          }}
        >
          Test social interaction
        </button>
      )}
      {rolls.length > 0 ? <SocialRolls rolls={rolls} /> : null}
    </section>
  );
}

/** With an LLM, whether today's chat with this colleague has counted. */
function ChatHint(props: {
  readonly run: WorkWeekRun;
  readonly colleagueId: string;
  readonly name: string;
}): JSX.Element {
  const counted = props.run.chatScoredToday(props.colleagueId);
  return (
    <p class="ww-social__hint" data-testid="social-chat-hint">
      <span
        class={`ww-social__dot ww-social__dot--chat${counted ? " is-on" : ""}`}
        data-testid="social-chat-dot"
      />{" "}
      {counted
        ? `Today's chat with ${props.name} has counted.`
        : `Chat with ${props.name} (Enter): one chat a day can also count.`}
    </p>
  );
}

/** What the colleague said to the latest answer, when the question gives that answer a reply. */
function SocialReply(props: { readonly text: string | undefined }): JSX.Element | null {
  if (props.text === undefined) return null;
  return (
    <p class="ww-social__reply" data-testid="social-reply">
      “{props.text}”
    </p>
  );
}

/**
 * Each roll with this colleague (SCR-791): one row per social capital, one column per interaction,
 * with the result only (SCR-1193).
 */
function SocialRolls(props: { readonly rolls: readonly SocialAward[] }): JSX.Element {
  // Tests are numbered; a scored chat says so, with its day (SCR-874).
  let tests = 0;
  const heads = props.rolls.map((r) =>
    r.source === "llm" ? `Chat ${weekdayName(r.day).slice(0, 3)}` : `#${String((tests += 1))}`,
  );
  return (
    <div class="ww-social__scroll">
      <table class="social-awards ww-social__rolls" data-testid="social-rolls">
        <thead>
          <tr>
            <th scope="col">Capital</th>
            {heads.map((head, i) => (
              <th key={i} scope="col" class="num">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SOCIAL_AXES.map((a) => (
            <tr key={a}>
              <th scope="row" style={{ borderLeftColor: SOCIAL_AXIS_INFO[a].color }}>
                {SOCIAL_AXIS_INFO[a].label}
              </th>
              {props.rolls.map((r, i) => (
                <td key={i} class="num">
                  <strong>{signed(r.scores[a])}</strong>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
      full={goTo === undefined && (!!a.sudoku || !!a.game)}
      theme="task"
    >
      <p class="ww-tasks__meta">{attemptStatus(a)}</p>
      {goTo !== undefined ? (
        <p class="ww-place" role="status">
          This task is done {goTo}. Go there and use it (marked "?").
        </p>
      ) : (
        <>
          {a.trivia ? <Quiz run={run} attempt={a} /> : null}
          {a.sudoku ? <Sudoku key={a.plays ?? 0} run={run} attempt={a} /> : null}
          {a.game ? <Minigame key={a.plays ?? 0} run={run} attempt={a} /> : null}
        </>
      )}
      {run.canReplay(a.id) ? (
        <p>
          <button type="button" class="computer__button" onClick={() => run.replay(a.id)}>
            Play again
          </button>
        </p>
      ) : null}
      <UnlockLine run={run} attempt={a} />
    </Panel>
  );
}

/** The questions of a trivia attempt, with the Help button. */
export function Quiz({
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
      <HelpButton
        run={run}
        active={attempt.status === "active"}
        effect="Grays out some of the wrong answers."
        onConfirm={() => {
          run.helpTrivia(attempt.id);
        }}
      />
      {trivia.questions.map((q) => {
        const given = trivia.answers[q.id];
        return (
          <ChoiceQuestion
            key={q.id}
            question={q.question}
            choices={q.choices.map((c) => {
              // Help leaves a wrong answer in place, grayed out (SCR-1003).
              const out = trivia.eliminated[q.id]?.includes(c.id) === true;
              const mark =
                given === undefined
                  ? ""
                  : c.id === q.correctChoiceId
                    ? "is-right"
                    : c.id === given
                      ? "is-wrong"
                      : "";
              return {
                id: c.id,
                text: c.text,
                mark: out ? `${mark} is-out` : mark,
                disabled: out || given !== undefined || attempt.status !== "active",
                onPick: () => run.answer(attempt.id, q.id, c.id),
              };
            })}
          >
            {given !== undefined ? (
              <p class="ww-line">
                {given === q.correctChoiceId ? "Correct. " : "Not quite. "}
                {q.explanation}
              </p>
            ) : null}
          </ChoiceQuestion>
        );
      })}
    </div>
  );
}

/** One multiple-choice question: quiz tasks and social questions look the same. */
function ChoiceQuestion(props: {
  readonly question: string;
  readonly choices: readonly {
    readonly id: string;
    readonly text: string;
    readonly mark: string;
    readonly disabled: boolean;
    readonly testId?: string;
    readonly onPick: () => void;
  }[];
  readonly children?: ComponentChildren;
}): JSX.Element {
  return (
    <div class="ww-quiz__q">
      <p>
        <strong>{props.question}</strong>
      </p>
      {props.choices.map((c, i) => (
        <button
          key={c.id}
          type="button"
          class={`computer__button ww-choice ${c.mark}`}
          data-testid={c.testId}
          disabled={c.disabled}
          onClick={c.onPick}
        >
          <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
        </button>
      ))}
      {props.children}
    </div>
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

/** The grid of a Sudoku attempt, with Help and the number pad. */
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
  if (!s) return <></>;
  const active = attempt.status === "active";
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
    <div class={`ww-sudoku-wrap${backing.class}`} style={backing.style}>
      {!active && attempt.quality !== undefined ? (
        <GameResult quality={attempt.quality} score={attempt.score} />
      ) : null}
      <HelpButton
        run={run}
        active={active}
        free={isPractice(attempt)}
        effect="Fills in most of the board."
        onAsking={setAsking}
        onConfirm={() => {
          if (run.helpSudoku(attempt.id)) setBoard(s.board);
        }}
      />
      <GameWords gameType={s.gameType} />
      {s.seconds === undefined ? (
        view
      ) : (
        <TimedSudoku run={run} attempt={attempt} seconds={s.seconds} stopped={asking}>
          {view}
        </TimedSudoku>
      )}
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
    <div class="ww-sudoku__pad">
      {Array.from({ length: props.size }, (_, i) => i + 1).map((n) => (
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

/** A signed number with a real minus sign. */
export function signed(n: number): string {
  return n >= 0 ? `+${String(n)}` : `\u2212${String(-n)}`;
}

/** "A", "B", "C"… for the nth answer of a multiple-choice question. */
export function choiceLetter(index: number): string {
  return String.fromCharCode(65 + (index % 26));
}

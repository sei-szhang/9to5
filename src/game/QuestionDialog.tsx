/**
 * The dialog of a timed question: a quiz question, a work talk, a social question or a meeting's
 * question. A clock runs while it is unanswered, and an answer is picked by chance when it ends.
 * Until then it cannot be closed, only abandoned.
 */
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  SOCIAL_AXIS_INFO,
  SOCIAL_GAIN,
  questionSeconds,
  type DialoguePrompt,
  type PromptRoll,
  type SocialOdds,
  type TriviaQuestion,
  type WorkWeekRun,
} from "../workweek";
import { CloseButton, HoldButton, off } from "../ui";
import { onQuestion, type Question } from "./ask";
import { BelowMinimumLine } from "./BelowMinimumLine";
import { Character } from "./Character";
import { overlayEsc, useCloseLock } from "./close-lock";
import { useStage } from "./dock/stage";
import { HintButton } from "./HintButton";
import { useTicker } from "./minigames/shared";
import { SocialStrip, stopAt, stopWithin } from "./SocialStrip";
import { useGameSound } from "./sound/context";
import { TimerBar } from "./minigames/TimerBar";
import { InsightHint, NoticedNote, OddsBar, talkStakes } from "./prompt-parts";
import { useModalKeys, useRun } from "./ww-hooks";
import { choiceLetter, signed } from "./words";

/** Shows the question asked last, on top of every window. */
export function QuestionHost({ run }: { readonly run: WorkWeekRun }): JSX.Element | null {
  const [asked, setAsked] = useState<{ readonly q: Question; readonly n: number }>();
  useEffect(
    () =>
      onQuestion((q) => {
        setAsked((last) => ({ q, n: (last?.n ?? 0) + 1 }));
      }),
    [],
  );
  if (!asked) return null;
  const close = (): void => {
    setAsked(undefined);
  };
  const { q, n } = asked;
  if (q.kind === "talk") return <TalkQuestion key={n} run={run} id={q.npcId} onClose={close} />;
  if (q.kind === "social")
    return <SocialQuestionView key={n} run={run} id={q.npcId} onClose={close} />;
  if (q.kind === "trivia")
    return <TriviaQuestionView key={n} run={run} id={q.attemptId} onClose={close} />;
  return <MeetingQuestion key={n} run={run} id={q.meetingId} onClose={close} />;
}

interface ViewProps {
  readonly run: WorkWeekRun;
  readonly id: string;
  readonly onClose: () => void;
}

/**
 * The window. `onAbandon` is offered while there is something to give up; `onClose` only once
 * there is not.
 */
function Frame(props: {
  readonly title: string;
  readonly theme: "person" | "task";
  /** The dialog's accessible name, where the title alone does not say which. */
  readonly label?: string;
  readonly kind?: "conversation" | undefined;
  readonly onAbandon?: (() => void) | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly children: ComponentChildren;
}): JSX.Element {
  const close = useRef(props.onClose);
  close.current = props.onClose;
  useCloseLock(true);
  useModalKeys(() => undefined);
  const inStrip = useStage(props.onAbandon);
  useLayoutEffect(() => {
    const esc = (): void => close.current?.();
    overlayEsc.current = esc;
    return () => {
      if (overlayEsc.current === esc) overlayEsc.current = undefined;
    };
  }, []);
  return (
    <div
      class="computer ww-question"
      role="dialog"
      aria-modal="true"
      aria-label={props.label ?? props.title}
      data-testid="question-dialog"
    >
      <div
        class={`computer__screen computer__screen--${props.theme} ww-panel${props.kind ? ` ww-panel--${props.kind}` : ""}`}
      >
        <div class="computer__bar">
          <span>{props.title}</span>
          <span class="computer__bar-actions">
            {props.onAbandon && !inStrip ? (
              <HoldButton class="computer__button ui-button--danger" onHold={props.onAbandon}>
                Abandon
              </HoldButton>
            ) : null}
            {props.onClose ? <CloseButton onClose={props.onClose} /> : null}
          </span>
        </div>
        <div class="ww-panel__body">{props.children}</div>
      </div>
    </div>
  );
}

/** Who the question is from, under a title that says what kind of talk it is (SCR-1562). */
function WithWho({ run, id }: { readonly run: WorkWeekRun; readonly id: string }) {
  const view = run.view(id);
  if (!view) return null;
  return (
    <p class="ww-question__who">
      <Character look={view.look} size={40} label={`Portrait of ${view.name}`} />
      <strong>{view.name}</strong>
    </p>
  );
}

interface Choice {
  readonly id: string;
  readonly text: string;
  readonly mark?: string;
  readonly out?: boolean;
  readonly testId?: string;
  readonly extra?: ComponentChildren;
}

/** One question with its answers and, until one is picked, the time left. */
function Asked(props: {
  readonly question: string;
  readonly seconds: number;
  readonly choices: readonly Choice[];
  readonly answered: boolean;
  readonly onPick: (choiceId: string) => void;
  /** The time is up: picks for the player. */
  readonly onTimeUp: () => void;
  /** What running out of time did, when not a pick by chance. */
  readonly lateText?: string | undefined;
  readonly children?: ComponentChildren;
}): JSX.Element {
  const [used, setUsed] = useState(0);
  const [late, setLate] = useState(false);
  const over = used >= props.seconds;
  useTicker(!props.answered && !over, (dt) => {
    setUsed((t) => Math.min(props.seconds, t + dt));
  });
  useEffect(() => {
    if (!over || props.answered) return;
    setLate(true);
    props.onTimeUp();
  }, [over]);
  return (
    <div class="ww-quiz__q">
      <p>
        <strong>{props.question}</strong>
      </p>
      {props.choices.map((c, i) => (
        <button
          key={c.id}
          type="button"
          class={`computer__button ww-choice ${c.mark ?? ""}${c.out === true ? " is-out" : ""}`}
          data-testid={c.testId}
          disabled={props.answered}
          {...off(!props.answered && c.out === true && "Ruled out by your hint.")}
          onClick={() => {
            props.onPick(c.id);
          }}
        >
          <b class="ww-choice__letter">{choiceLetter(i)}.</b> {c.text}
          {c.extra}
        </button>
      ))}
      {late ? (
        <p class="ww-gatehint" role="status" data-testid="timed-out">
          {props.lateText ?? "Time ran out: picked at random."}
        </p>
      ) : null}
      {props.children}
      {props.answered ? null : (
        <TimerBar left={props.seconds - used} total={props.seconds} label="left" />
      )}
    </div>
  );
}

function Continue(props: { readonly onClick: () => void; readonly label?: string }): JSX.Element {
  return (
    <p>
      <button
        type="button"
        class="computer__button ww-offer__accept"
        data-testid="question-continue"
        onClick={props.onClick}
      >
        {props.label ?? "Continue"}
      </button>
    </p>
  );
}

const promptSeconds = (p: DialoguePrompt): number =>
  questionSeconds({ ...p, answers: p.choices.map((c) => c.text) });

/** The answer picked and its roll, which counts once the slider has stopped on it. */
interface Rolled {
  readonly answerId: string;
  readonly stop: number | undefined;
}

/**
 * Holds a picked answer back until its slider stops (or the window goes first), so no bar or
 * notice gives the outcome away while it moves. `apply` makes it count.
 */
function useRolled() {
  const [rolled, setRolled] = useState<Rolled>();
  const owed = useRef<(() => void) | undefined>(undefined);
  const commit = (): void => {
    const apply = owed.current;
    owed.current = undefined;
    apply?.();
  };
  useEffect(() => commit, []);
  /** With no `stop` there is nothing to show, and it counts at once. */
  const roll = (answerId: string, stop: number | undefined, apply: () => void): void => {
    owed.current = apply;
    setRolled({ answerId, stop });
    if (stop === undefined) commit();
  };
  return { rolled, roll, commit };
}

/** Where the slider stops on a reputation bar: in the part rolled, as far in as the roll was. */
const reputationStop = ({ roll, percent, won }: PromptRoll): number =>
  won
    ? stopWithin(0, percent, roll / percent)
    : stopWithin(percent, 100 - percent, (roll - percent) / (100 - percent));

/** The answers of a reputation question: each with what it can gain and lose. */
function reputationChoices(
  prompt: DialoguePrompt,
  odds: Readonly<Record<string, number>>,
  { rolled, commit }: Pick<ReturnType<typeof useRolled>, "rolled" | "commit">,
  /** Whether the picked answer paid off, once it counts. */
  won: boolean | undefined,
): Choice[] {
  return prompt.choices.map((c) => {
    const chosen = rolled?.answerId === c.id;
    const landed = won === undefined ? "is-chosen" : won ? "is-right" : "is-wrong";
    return {
      id: c.id,
      text: c.text,
      testId: `prompt-choice-${c.id}`,
      mark: chosen ? landed : "",
      extra: (
        <>
          <NoticedNote choice={c} />
          <OddsBar
            gain={c.reward.reputation}
            loss={c.penalty.reputation}
            win={odds[c.id] ?? c.reward.percent}
            stop={chosen ? rolled.stop : undefined}
            onStop={commit}
          />
        </>
      ),
    };
  });
}

type TalkReplyShown = NonNullable<ReturnType<WorkWeekRun["answerPrompt"]>>;

/** How a work talk went: the NPC's line, Reputation, EP and what it unlocked. */
function TalkResult(props: {
  readonly run: WorkWeekRun;
  readonly reply: TalkReplyShown;
  readonly ep: number;
  readonly onClose: () => void;
}): JSX.Element {
  const { reply: r } = props;
  return (
    <>
      <p class="ww-line">
        “{r.line?.text ?? "Thanks."}”{" "}
        <span class="ww-delta" data-testid="prompt-result">
          {r.won ? "Paid off" : "Backfired"}: Reputation {signed(r.delta)}
        </span>{" "}
        <span class="ww-delta" data-testid="talk-ep">
          +{props.ep} EP
        </span>
      </p>
      {r.access === undefined ? null : (
        <p class="ww-unlock" data-testid="unlock-result">
          {r.access}
        </p>
      )}
      <BelowMinimumLine run={props.run} action="Close this to see the day results." />
      <Continue onClick={props.onClose} />
    </>
  );
}

/** A work talk: each answer with both outcomes, and a hint. */
function TalkQuestion({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [start] = useState(() => run.view(id));
  const [reply, setReply] = useState<TalkReplyShown>();
  const slide = useRolled();
  const odds = useRef<Readonly<Record<string, number>>>({});
  const live = run.view(id);
  if (live?.prompt && !reply) odds.current = live.promptOdds;
  const prompt = start?.prompt;
  if (!start || !prompt) return null;
  const pick = (choiceId: string): void => {
    const rolled = run.rollPrompt(id, choiceId);
    if (!rolled) {
      onClose();
      return;
    }
    slide.roll(choiceId, reputationStop(rolled), () => {
      const r = run.answerPrompt(id, choiceId);
      if (r) setReply(r);
      else onClose();
    });
  };
  return (
    <Frame
      title="Work talk"
      label={`Work talk: ${start.name}`}
      kind="conversation"
      theme="person"
      onClose={reply ? onClose : undefined}
      onAbandon={
        slide.rolled
          ? undefined
          : () => {
              run.abandonPrompt(id);
              onClose();
            }
      }
    >
      <WithWho run={run} id={id} />
      <p class="ww-tasks__meta" data-testid="talk-reward">
        {talkStakes(prompt, start.conversationEp ?? 0)}
      </p>
      <Asked
        question={prompt.question}
        seconds={promptSeconds(prompt)}
        answered={slide.rolled !== undefined}
        onPick={pick}
        onTimeUp={() => {
          const ids = prompt.choices.map((c) => c.id);
          pick(run.timeoutChoice(`talk:${id}:${prompt.id}`, ids) ?? "");
        }}
        choices={reputationChoices(prompt, odds.current, slide, reply?.won)}
      >
        {reply ? (
          <TalkResult run={run} reply={reply} ep={start.conversationEp ?? 0} onClose={onClose} />
        ) : slide.rolled ? null : (
          <>
            <InsightHint prompt={prompt} />
            <HintButton
              run={run}
              active={run.canHelpPrompt(id)}
              effect="Raises every answer's odds."
              onConfirm={() => run.helpPrompt(id)}
            />
          </>
        )}
      </Asked>
    </Frame>
  );
}

/** One sound for a right answer and one for a wrong one. */
function useAnswerSound(): (right: boolean) => void {
  const play = useGameSound();
  return (right) => {
    play(right ? "good" : "bad");
  };
}

/** Rolls a social answer, and applies it when the slider stops. */
function useSocialRoll(run: WorkWeekRun, id: string) {
  const slide = useRolled();
  const [done, setDone] = useState(false);
  const answerSound = useAnswerSound();
  const roll = (answerId: string, index: number): void => {
    const award = run.rollSocialAnswer(id, index);
    // Where inside the color it stops follows the gain, so no other draw is needed.
    const stop =
      award?.odds && award.landed
        ? stopAt(award.odds, award.landed, spotOf(award.scores[award.landed]))
        : undefined;
    slide.roll(answerId, stop, () => {
      const colors = run.socialColors(id);
      const counted = run.testSocial(id, index);
      // Right when it landed on one of the person's colors.
      if (counted?.landed) answerSound(colors.length === 0 || colors.includes(counted.landed));
      setDone(true);
    });
  };
  return { rolled: slide.rolled, done, roll, commit: slide.commit };
}

/** A gain as a spot from 0 to 1 within its color. */
const spotOf = (gain: number): number =>
  (gain - SOCIAL_GAIN.min) / (SOCIAL_GAIN.max - SOCIAL_GAIN.min);

/** What the roll gave, and what the person says back. */
function SocialResultLines({ run, id }: { readonly run: WorkWeekRun; readonly id: string }) {
  const award = run.socialAwards.findLast((a) => a.npcId === id && a.landed);
  const reply = run.socialReply(id);
  return (
    <>
      {award?.landed === undefined ? null : (
        <p class="ww-line" role="status" data-testid="social-result">
          {signed(award.scores[award.landed])} {SOCIAL_AXIS_INFO[award.landed].label}
        </p>
      )}
      {reply === undefined ? null : (
        <p class="ww-social__reply" data-testid="social-reply">
          “{reply}”
        </p>
      )}
    </>
  );
}

/** A social question: each answer shows its odds, and the one picked rolls a color. */
function SocialQuestionView({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [start] = useState(() => ({
    name: run.view(id)?.name ?? id,
    asked: run.socialQuestion(id),
    n: run.socialCount(id),
  }));
  const { rolled, done, roll, commit } = useSocialRoll(run, id);
  const odds = useRef<readonly SocialOdds[]>([]);
  if (!rolled) odds.current = run.socialAnswerOdds(id) ?? [];
  const question = start.asked?.question;
  if (!question) return null;
  const pick = (answerId: string): void => {
    roll(
      answerId,
      question.answers.findIndex((a) => a.id === answerId),
    );
  };
  return (
    <Frame
      title="Social interaction"
      label={`Social interaction: ${start.name}`}
      theme="person"
      onClose={done ? onClose : undefined}
      onAbandon={
        rolled
          ? undefined
          : () => {
              run.abandonSocial(id);
              onClose();
            }
      }
    >
      <WithWho run={run} id={id} />
      <div data-testid="social-question">
        <Asked
          question={question.question}
          seconds={questionSeconds({ ...question, answers: question.answers.map((a) => a.text) })}
          answered={rolled !== undefined}
          onPick={pick}
          onTimeUp={() => {
            const ids = question.answers.map((a) => a.id);
            pick(run.timeoutChoice(`social:${id}:${String(start.n)}`, ids) ?? "");
          }}
          choices={question.answers.map((a, i) => {
            const own = odds.current[i];
            const chosen = rolled?.answerId === a.id;
            return {
              id: a.id,
              text: a.text,
              testId: `social-answer-${String(i)}`,
              mark: chosen ? "is-chosen" : "",
              extra: own ? (
                <SocialStrip odds={own} stop={chosen ? rolled.stop : undefined} onStop={commit} />
              ) : null,
            };
          })}
        >
          {done ? <SocialResultLines run={run} id={id} /> : null}
          {done ? <Continue onClick={onClose} /> : null}
          {rolled ? null : (
            <HintButton
              run={run}
              active={run.canHelpSocial(id)}
              effect="Leans every answer to their color."
              onConfirm={() => run.helpSocial(id)}
            />
          )}
        </Asked>
      </div>
    </Frame>
  );
}

/** A quiz question's answers; once one is picked, the right one and a wrong pick are marked. */
function quizChoices(
  q: TriviaQuestion,
  given: string | undefined,
  out: readonly string[],
): Choice[] {
  const mark = (id: string): string => {
    if (given === undefined) return "";
    if (id === q.correctChoiceId) return "is-right";
    return id === given ? "is-wrong" : "";
  };
  // Help leaves a wrong answer in place, grayed out (SCR-1003).
  return q.choices.map((c) => ({
    id: c.id,
    text: c.text,
    out: out.includes(c.id),
    mark: mark(c.id),
  }));
}

/** A Challenge gives every question the same time; elsewhere the words decide. */
const quizSeconds = (run: WorkWeekRun, q: TriviaQuestion): number =>
  run.challenge?.seconds ?? questionSeconds({ ...q, answers: q.choices.map((c) => c.text) });

/** Records a quiz answer, with the sound of right or wrong; a refused one closes the window. */
function useQuizAnswer(run: WorkWeekRun, id: string, onClose: () => void) {
  const answerSound = useAnswerSound();
  return (questionId: string, choiceId: string): void => {
    const right = run.answer(id, questionId, choiceId);
    if (right === undefined) onClose();
    else answerSound(right);
  };
}

/** A quiz task, one question at a time, each against its own clock. */
function TriviaQuestionView({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const a = run.attempts.get(id);
  const open = (): string | undefined =>
    a?.trivia?.questions.find((q) => a.trivia?.answers[q.id] === undefined)?.id;
  const [current, setCurrent] = useState(open);
  const answerQuiz = useQuizAnswer(run, id, onClose);
  const trivia = a?.trivia;
  const q = trivia?.questions.find((x) => x.id === current);
  if (!a || !trivia || !q) return null;
  const given = trivia.answers[q.id];
  const active = a.status === "active";
  const out = trivia.eliminated[q.id] ?? [];
  return (
    <Frame
      title={a.offer.task.title}
      theme="task"
      onClose={active ? undefined : onClose}
      onAbandon={
        active
          ? () => {
              run.abandon(id);
              onClose();
            }
          : undefined
      }
    >
      <div class="ww-quiz">
        {given === undefined ? (
          <HintButton
            solves
            run={run}
            active={run.canHelpTrivia(id)}
            effect="Grays out some of the wrong answers."
            onConfirm={() => {
              run.helpTrivia(id);
            }}
          />
        ) : null}
        <Asked
          key={q.id}
          question={q.question}
          seconds={quizSeconds(run, q)}
          answered={given !== undefined}
          onPick={(choiceId) => {
            answerQuiz(q.id, choiceId);
          }}
          onTimeUp={() => {
            const ids = q.choices.map((c) => c.id).filter((c) => !out.includes(c));
            answerQuiz(q.id, run.timeoutChoice(`trivia:${id}:${q.id}`, ids) ?? "");
          }}
          choices={quizChoices(q, given, out)}
          lateText={run.challenge ? "Time ran out." : undefined}
        >
          {given === undefined ? null : (
            <>
              <p class="ww-line">
                {given === q.correctChoiceId ? "Correct. " : "Not quite. "}
                {q.explanation}
              </p>
              {active ? (
                <Continue
                  label="Next question"
                  onClick={() => {
                    setCurrent(open());
                  }}
                />
              ) : (
                <>
                  <BelowMinimumLine run={run} action="Close this to see the day results." />
                  <Continue onClick={onClose} />
                </>
              )}
            </>
          )}
        </Asked>
      </div>
    </Frame>
  );
}

/** The question a meeting asks. */
function MeetingQuestion({ run, id, onClose }: ViewProps): JSX.Element | null {
  useRun(run);
  const [start] = useState(() => run.meetingView(id));
  const live = run.meetingView(id);
  const slide = useRolled();
  if (start?.step.kind !== "prompt" || live?.step.kind !== "prompt") return null;
  const { prompt } = start.step;
  const { odds, result } = live.step;
  const pick = (choiceId: string): void => {
    const rolled = run.rollMeetingPrompt(id, choiceId);
    if (!rolled) {
      onClose();
      return;
    }
    slide.roll(choiceId, reputationStop(rolled), () => {
      if (!run.answerMeetingPrompt(id, choiceId)) onClose();
    });
  };
  return (
    <Frame
      title={start.meeting.title}
      theme="task"
      onClose={result ? onClose : undefined}
      onAbandon={
        slide.rolled
          ? undefined
          : () => {
              run.abandonMeetingPrompt(id);
              onClose();
            }
      }
    >
      <Asked
        question={prompt.question}
        seconds={promptSeconds(prompt)}
        answered={slide.rolled !== undefined}
        onPick={pick}
        onTimeUp={() => {
          const ids = prompt.choices.map((c) => c.id);
          pick(run.timeoutChoice(`meeting:${id}:${prompt.id}`, ids) ?? "");
        }}
        choices={reputationChoices(prompt, odds, slide, result?.won)}
      >
        {result ? (
          <>
            <p class="ww-line" data-testid="prompt-result">
              {result.won ? "Paid off" : "Backfired"}: Reputation {signed(result.delta)}
            </p>
            <Continue onClick={onClose} />
          </>
        ) : slide.rolled ? null : (
          <>
            <InsightHint prompt={prompt} />
            <HintButton
              run={run}
              active={run.canHelpMeeting(id)}
              effect="Raises every answer's odds."
              onConfirm={() => run.helpMeetingPrompt(id)}
            />
          </>
        )}
      </Asked>
    </Frame>
  );
}

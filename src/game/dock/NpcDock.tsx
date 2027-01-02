import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  SOCIAL_AXES,
  SOCIAL_AXIS_INFO,
  awardTotals,
  swatchBackground,
  type DialogueLine,
  type NetworkRequirement,
  type NpcView,
  type SocialAward,
  type TaskAttempt,
  type WorkWeekRun,
} from "../../workweek";
import type { Mood } from "../../core";
import { askQuestion } from "../ask";
import { BelowMinimumLine } from "../BelowMinimumLine";
import { MeetingFacts } from "../Calendar";
import { Character } from "../Character";
import { talkStakes } from "../prompt-parts";
import { signed } from "../words";
import { UnlockLine } from "../WorkWeekPanels";
import { offerChoice, offerRewards } from "../tasks/offers";
import { useRun } from "../ww-hooks";
import { announceLeave, onReaction } from "../rewards/react";
import { Dock, type DockOption, type DockProps } from "./Dock";
import { answeredQuizzes, triviaReply } from "./trivia-reply";
import { ReputationBar } from "./ReputationBar";

interface NpcProps {
  readonly run: WorkWeekRun;
  readonly npcId: string;
  readonly onClose: () => void;
  /** Opens a task's window, from "Start now". */
  readonly onStart: (attemptId: string) => void;
}

/** What the panel needs to know while it is open. */
interface Talk extends NpcProps {
  readonly view: NpcView;
  readonly finished: readonly TaskAttempt[];
  readonly finish: (done: readonly TaskAttempt[]) => void;
}

const KINDS = {
  ambient: "Chat",
  conversation: "Work talk",
  task: "Task offer",
  meeting: "Meeting invite",
} as const;

/** The dialog's title; a Challenge names what it starts instead of a task offer. */
function kindOf({ run, view }: Talk): string {
  if (!run.challenge || view.badge !== "task") return KINDS[view.badge];
  return view.offer?.task.activity.type === "minigame" ? "Minigame" : "Quiz";
}

/** Handoffs and deliveries this NPC can finish. */
function handoffs(t: Talk): DockOption[] {
  const { run, view } = t;
  return [
    ...view.talkTasks.map((a) => ({
      label: "Confirm the handoff",
      tag: a.offer.task.title,
      onPick: () => {
        if (run.confirmTalk(a.id)) t.finish([a]);
      },
    })),
    ...view.turnInTasks.map((a) => ({
      label: `Hand over the ${run.itemLabel(a) ?? "item"}`,
      testId: "turn-in",
      onPick: () => {
        t.finish(run.turnIn(view.placement.id));
      },
    })),
  ];
}

/** Today's work talk. */
function workTalk(t: Talk): DockOption[] {
  const { view, npcId } = t;
  if (!view.prompt) return [];
  const stakes = talkStakes(view.prompt, t.run.earnsEp ? view.conversationEp : undefined);
  return [
    {
      label: "Work talk",
      ...(stakes === ""
        ? {}
        : { tag: stakes.startsWith("Your reputation") ? "Reputation" : stakes }),
      testId: "talk-start",
      onPick: () => {
        askQuestion({ kind: "talk", npcId });
      },
    },
  ];
}

/** Today's task offer: accept it, or in a Challenge, start it. */
function offerOptions(t: Talk): DockOption[] {
  const { run, view, onStart } = t;
  const offer = view.offer;
  if (!offer) return [];
  if (run.challenge) {
    return [
      {
        label: "Start",
        tag: offer.task.title,
        testId: "challenge-start",
        onPick: () => {
          const a = run.accept(offer.id);
          if (!a) return;
          if (a.trivia) askQuestion({ kind: "trivia", attemptId: a.id });
          else onStart(a.id);
        },
      },
    ];
  }
  const choice = offerChoice({ run, offer, onPlay: onStart });
  return "status" in choice ? [] : [{ label: choice.label, onPick: choice.onPick }];
}

/**
 * Their favor to offer: not right after a task is finished here, as the same favor back beside its
 * reward read as the reward to pick (SCR-2495).
 */
const favorOf = (t: Talk) => (t.finished.length > 0 ? undefined : t.view.favor);

/** Their favor, while it raises something a goal is short of (SCR-2250). */
function favorOptions(t: Talk): DockOption[] {
  const { run } = t;
  const offer = favorOf(t);
  if (!offer) return [];
  return [
    {
      label: "Accept favor",
      tag: offer.task.title,
      testId: "favor",
      onPick: () => {
        run.accept(offer.id);
      },
    },
  ];
}

/** Accepted tasks that can be played right here (SCR-641). */
function starts(t: Talk): DockOption[] {
  const { run, npcId, onStart } = t;
  return run
    .startableFrom(npcId)
    .filter((a) => run.placeToGo(a) === undefined)
    .map((a) => ({
      label: run.underway(a.id) ? "Resume" : "Start now",
      tag: a.offer.task.title,
      testId: "start-task",
      onPick: () => {
        if (a.trivia) askQuestion({ kind: "trivia", attemptId: a.id });
        else onStart(a.id);
      },
    }));
}

/** A meeting this NPC invites the player to. */
function invite(t: Talk): DockOption[] {
  const { run, view, npcId } = t;
  const entry = view.meetingOffer;
  if (!entry || !run.canAcceptMeeting(entry.meeting.id)) return [];
  return [
    {
      label: "Accept meeting",
      onPick: () => {
        run.acceptMeetingOffer(npcId);
      },
    },
  ];
}

/** A social question, while this NPC still has one (SCR-160). */
function getToKnow(t: Talk): DockOption[] {
  const { run, npcId } = t;
  const left = run.socialCap - run.socialCount(npcId);
  if (run.challenge || !run.socialOpen || left <= 0) return [];
  return [
    {
      label: "Get to know",
      tag: `${String(left)} left`,
      testId: "social-test",
      onPick: () => {
        askQuestion({ kind: "social", npcId });
      },
    },
  ];
}

/** What it takes to network, a colored box for each social capital asked (SCR-2670). */
function Needs({ needs }: { readonly needs: readonly NetworkRequirement[] }): JSX.Element {
  return (
    <span class="dock__needs" data-testid="network-needs">
      Req.
      {needs.map((n) => {
        const { label, color } = SOCIAL_AXIS_INFO[n.axis];
        const sign = n.op === "min" ? "≥" : "≤";
        return (
          <span key={n.axis} class={`dock__need${n.met ? " is-met" : ""}`}>
            <span class="dock__box" style={{ background: color }} role="img" aria-label={label} />
            {sign} {n.value}
          </span>
        );
      })}
    </span>
  );
}

/** Network, once there is nothing else to choose here; locked until every need is met. */
function networking(t: Talk, said: (line: string) => void): DockOption[] {
  const { run, npcId } = t;
  const needs = run.networkNeeds(npcId);
  if (!needs) return [];
  const short = needs.some((n) => !n.met);
  const why = short
    ? "Your social capital is not there yet."
    : run.gainsOff
      ? "Auto play has been on in this run."
      : undefined;
  return [
    {
      label: "Network",
      tag: <Needs needs={needs} />,
      testId: "network",
      off: why,
      passive: true,
      onPick: () => {
        const line = run.network(npcId);
        if (line !== undefined) said(line);
      },
    },
  ];
}

/** A heart once networked, then a dot for each social question and today's scored chat. */
function Pips({ run, npcId }: { readonly run: WorkWeekRun; readonly npcId: string }) {
  if (run.challenge) return null;
  const networked = run.isNetworked(npcId);
  if (!networked && !run.socialOpen) return null;
  return (
    <span class="dock__pips" data-testid="social-panel">
      {networked ? (
        <span class="dock__heart" role="img" aria-label="Networked" data-testid="networked">
          ♥
        </span>
      ) : null}
      {run.socialOpen ? <Dots run={run} npcId={npcId} /> : null}
    </span>
  );
}

function Dots({ run, npcId }: { readonly run: WorkWeekRun; readonly npcId: string }) {
  const count = run.socialCount(npcId);
  const cap = run.socialCap;
  return (
    <span
      class="ww-social__dots"
      role="img"
      aria-label={`${String(count)} of ${String(cap)}`}
      data-testid="social-dots"
    >
      {Array.from({ length: cap }, (_, i) => (
        <span key={i} class={`ww-social__dot${i < count ? " is-on" : ""}`} />
      ))}
      {run.chatScoredToday(npcId) ? (
        <span class="ww-social__dot ww-social__dot--chat is-on" data-testid="social-chat-dot" />
      ) : null}
    </span>
  );
}

/** The last cheer or slump of this NPC since the panel opened. */
function useReaction(npcId: string): DockProps["reaction"] {
  const [last, setLast] = useState<DockProps["reaction"]>(undefined);
  useEffect(
    () =>
      onReaction((id, kind) => {
        if (id === npcId) setLast((was) => ({ kind, n: (was?.n ?? 0) + 1 }));
      }),
    [npcId],
  );
  return last;
}

/** How long a gain is on screen, as long as its animation. */
const FLOAT_MS = 4000;

/** What the last answer moved, rising from the picture. */
function Gains({ award }: { readonly award: SocialAward | undefined }): JSX.Element | null {
  // Once gone it stays gone: hidden by a window and shown again, it would rise a second time.
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGone(true);
    }, FLOAT_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, []);
  const scores = award ? awardTotals([award])[0]?.scores : undefined;
  if (!scores) return null;
  return (
    <span data-testid="social-gains" hidden={gone}>
      {SOCIAL_AXES.map((a) => (
        <span key={a} class={`dock__float${scores[a] === 0 ? " is-none" : ""}`} data-axis={a}>
          {signed(scores[a])} {SOCIAL_AXIS_INFO[a].label}
        </span>
      ))}
    </span>
  );
}

/** The face they make at what has happened since the panel opened. */
function moodSince(
  run: WorkWeekRun,
  npcId: string,
  start: { readonly reputation: number; readonly awards: number },
): Mood | undefined {
  const fresh = run.socialAwards.filter((a) => a.npcId === npcId).slice(start.awards);
  const social = fresh.reduce(
    (sum, a) => sum + SOCIAL_AXES.reduce((s, x) => s + a.scores[x], 0),
    0,
  );
  const change = run.reputation - start.reputation + social;
  return change > 0 ? "happy" : change < 0 ? "sad" : undefined;
}

/** What is said: the offer's pitch, else the NPC's small talk. */
function spoken(t: Talk, ambient: DialogueLine | undefined): string {
  const offer = t.run.challenge ? undefined : t.view.offer;
  if (offer) return `“${offer.task.description}”`;
  return ambient ? `“${ambient.text}”` : "";
}

/** Under the line: the offered task and its rewards, places to go, requirements and what was unlocked. */
function Details({ t }: { readonly t: Talk }): JSX.Element {
  const { run, view, npcId } = t;
  const offer = view.offer;
  const choice =
    offer && !run.challenge ? offerChoice({ run, offer, onPlay: t.onStart }) : undefined;
  const favor = favorOf(t);
  return (
    <>
      {offer && !run.challenge ? (
        <div class="dock__task" data-testid="offer-task">
          <strong>{offer.task.title}</strong>
          <span>{offerRewards(run, offer)}</span>
          {choice && "status" in choice ? <p class="ww-gatehint">{choice.status}</p> : null}
        </div>
      ) : null}
      {favor && !offer ? (
        <div class="dock__task" data-testid="favor-task">
          <strong>{favor.task.title}</strong>
          <span>{offerRewards(run, favor)}</span>
        </div>
      ) : null}
      {view.meetingOffer ? (
        <div class="ww-cal__card" data-meeting={view.meetingOffer.meeting.id}>
          <MeetingFacts entry={view.meetingOffer} />
        </div>
      ) : null}
      {run.startableFrom(npcId).map((a) => {
        const goTo = run.placeToGo(a);
        return goTo === undefined ? null : (
          <p key={a.id} class="ww-place" data-testid="accepted-task">
            <strong>{a.offer.task.title}</strong>: go {goTo} (marked with a flag).
          </p>
        );
      })}
      {run.chainHints(npcId).map((hint) => (
        <p key={hint} class="ww-gatehint" data-testid="chain-hint">
          {hint}
        </p>
      ))}
      <BelowMinimumLine run={run} action="Close this to see the day results." />
      {view.gate ? <ReputationBar run={run} gate={view.gate} /> : null}
      {view.gateHint && !view.gate ? (
        <p class="ww-gatehint" data-testid="gate-hint">
          {view.gateHint}
        </p>
      ) : null}
      {t.finished.map((a) => (
        <UnlockLine key={a.id} run={run} attempt={a} />
      ))}
    </>
  );
}

/**
 * Talking to an NPC (WW1.1-03, WW1.1-05) in the interaction panel (SCR-1880): what they say, and
 * today's talk, task, delivery, meeting and social question as choices.
 */
export function NpcDock(props: NpcProps): JSX.Element | null {
  const { run, npcId } = props;
  useRun(run);
  const [ambient] = useState<DialogueLine | undefined>(() => run.nextAmbient(npcId));
  const [finished, finish] = useState<readonly TaskAttempt[]>([]);
  const [start] = useState(() => ({
    quizzes: answeredQuizzes(run, npcId),
    reputation: run.reputation,
    awards: run.socialAwards.filter((a) => a.npcId === npcId).length,
  }));
  const [networkLine, setNetworkLine] = useState<string | undefined>(undefined);
  const reaction = useReaction(npcId);
  useEffect(
    () => () => {
      announceLeave(npcId, run.reputation - start.reputation);
    },
    [run, npcId, start],
  );
  const view = run.view(npcId);
  if (!view) return null;
  const t: Talk = { ...props, view, finished, finish };
  const awards = run.socialAwards.filter((a) => a.npcId === npcId);
  const reply = triviaReply(run, npcId, start.quizzes);
  const mood = reply ? (reply.right ? "happy" : "sad") : moodSince(run, npcId, start);
  const said = networkLine ?? reply?.text;
  const options = [
    ...handoffs(t),
    ...offerOptions(t),
    ...favorOptions(t),
    ...starts(t),
    ...invite(t),
    ...workTalk(t),
    ...getToKnow(t),
  ];
  return (
    <Dock
      label={`${kindOf(t)}: ${view.name}`}
      onClose={props.onClose}
      testId="person-header"
      picture={
        <Character
          look={view.look}
          {...(mood ? { mood } : {})}
          size={92}
          label={`Portrait of ${view.name}`}
        />
      }
      name={view.name}
      reaction={reaction}
      under={<Pips run={run} npcId={npcId} />}
      role={
        <>
          <span
            class="ww-person__swatch"
            style={{ background: swatchBackground(view.personality) }}
          />
          <span>{view.title}</span>
          <span>· {view.personality.label}</span>
        </>
      }
      line={said === undefined ? spoken(t, ambient) : `“${said}”`}
      floats={
        awards.length > start.awards ? (
          <Gains key={awards.length} award={awards[awards.length - 1]} />
        ) : null
      }
      options={options.length > 0 ? options : networking(t, setNetworkLine)}
    >
      <Details t={t} />
    </Dock>
  );
}

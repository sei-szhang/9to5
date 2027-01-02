/** The next step to take now. */
import type { WorkWeekRun } from "../run";
import {
  type PlanContext,
  type Goals,
  type Candidate,
  today,
  DAY_END,
  nodeOf,
  roomOfNpc,
  type PlanStep,
  MEETING_LEAD_MINUTES,
  roomOfPlacement,
  stepKey,
} from "./types";
import { wanted, meetingStep, stuck, attemptSteps } from "./work";
import { deadlineMinute, weekMinute, minutesOf } from "../time";
import { worthAccepting, bestChoice, socialAnswer } from "./worth";
import { type DialoguePrompt, WEEKDAYS } from "../types";
import { aimsOf } from "../aims";

/** What can be taken up at the computer: mail offers and meeting invitations. */
function computerSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  const out: Candidate[] = [];
  for (const o of run.offers.values()) {
    if (o.source !== "mail" || !run.canAccept(o.id)) continue;
    const want = wanted(run, ctx, goals, o.task);
    if (want)
      out.push({
        step: { kind: "computer", action: { type: "accept", offerId: o.id } },
        by: deadlineMinute(o.deadline),
        ...want,
      });
  }
  for (const { meeting: m } of run.invitations())
    if (worthAccepting(run, ctx, goals, m.id))
      out.push({
        step: { kind: "computer", action: { type: "invite", meetingId: m.id } },
        by: weekMinute(m.day, m.start),
      });
  return out;
}

/** The work talk answer to give, when the talk is any use to the objectives. */
function talkChoice(
  run: WorkWeekRun,
  goals: Goals,
  prompt: DialoguePrompt,
  odds: Readonly<Record<string, number>>,
): string | undefined {
  const unlocks = prompt.choices.some((x) =>
    (x.reward.unlock ?? []).some((id) => run.access.isLocked(id)),
  );
  if (!(goals.everything || goals.reputation || (goals.stuck && unlocks))) return undefined;
  const best = bestChoice(run, prompt, odds);
  return best && !best.breaksLimit && best.risk === 0 ? best.choiceId : undefined;
}

/** The favors that raise a goal of today, unless one is in hand (SCR-2250). */
function favorSteps(run: WorkWeekRun, ctx: PlanContext): Candidate[] {
  const { day, minute } = today(run);
  if (minute >= DAY_END || run.activeAttempts().some((a) => a.offer.favor)) return [];
  return run.files.setup.npcPlacements.flatMap((c) => {
    if (c.favor === undefined || !ctx.reachable.has(nodeOf(roomOfNpc(c, ctx)))) return [];
    const offer = run.view(c.id)?.favor;
    const favor = offer ? run.favorHelpsToday(c.id) : 0;
    if (!offer || favor === 0) return [];
    const action = { type: "accept", offerId: offer.id } as const;
    const step: PlanStep = { kind: "npc", npcId: c.id, action };
    return [{ step, by: weekMinute(day, DAY_END), favor }];
  });
}

/** What the NPCs have for the player today. */
function npcSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  const out: Candidate[] = [];
  const { day, minute } = today(run);
  const tonight = weekMinute(day, DAY_END);
  if (minute >= DAY_END) return out;
  for (const c of run.files.setup.npcPlacements) {
    if (!ctx.reachable.has(nodeOf(roomOfNpc(c, ctx)))) continue;
    const view = run.view(c.id);
    if (!view) continue;
    const add = (
      action: Extract<PlanStep, { kind: "npc" }>["action"],
      by: number = tonight,
      extra = false,
    ): void => {
      out.push({ step: { kind: "npc", npcId: c.id, action }, by, extra });
    };
    const want = view.offer && wanted(run, ctx, goals, view.offer.task);
    if (view.offer && want)
      add(
        { type: "accept", offerId: view.offer.id },
        deadlineMinute(view.offer.deadline),
        want.extra,
      );
    const m = view.meetingOffer?.meeting;
    if (m && worthAccepting(run, ctx, goals, m.id)) add({ type: "meeting", meetingId: m.id });
    const reply = view.prompt && talkChoice(run, goals, view.prompt, view.promptOdds);
    if (reply) add({ type: "talk", choiceId: reply });
    const answer = socialAnswer(run, c.id, goals.social);
    if (answer !== undefined) add({ type: "social", answerIndex: answer });
  }
  out.push(...favorSteps(run, ctx));
  return out;
}

/** The next time of day at which something new can happen, at the latest 17:00. */
function nextEvent(run: WorkWeekRun, ctx: PlanContext): { until: number; for: string } {
  const { day, minute } = today(run);
  let best = { until: DAY_END, for: "the end of the day" };
  const at = (time: number, what: string): void => {
    if (time > minute && time < best.until) best = { until: time, for: what };
  };
  const newMail = "new mail";
  for (const e of run.files.playerSchedule.days[day]?.emails ?? []) at(minutesOf(e.at), newMail);
  for (const m of run.meetings) {
    if (m.day !== day) continue;
    if (m.automatic) at(m.invitationAt % 1440, "a meeting invitation");
    if (run.onCalendar(m.id) && ctx.reachable.has(nodeOf(m)))
      at(minutesOf(m.start) - MEETING_LEAD_MINUTES, `the meeting "${m.title}"`);
  }
  for (const time of unlockTimes(run, day)) at(time, "a door to open");
  return best;
}

/** When locked doors and floors open by themselves on `day`. */
function unlockTimes(run: WorkWeekRun, day: number): number[] {
  const access = run.files.access;
  return [...(access?.doors ?? []), ...(access?.floors ?? [])].flatMap(({ unlocksAt }) =>
    unlocksAt && unlocksAt.day === WEEKDAYS[day] ? [minutesOf(unlocksAt.at)] : [],
  );
}

/** The objects whose game of today is still to be played, when the objectives ask for games. */
function gameSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  if (goals.games <= 0) return [];
  const by = weekMinute(today(run).day, DAY_END);
  const weekday = WEEKDAYS[today(run).day] ?? "fri";
  return (run.files.setup.objectTasks ?? []).flatMap((t) => {
    const room = roomOfPlacement(run, t.placementId);
    if (!room || !ctx.reachable.has(nodeOf(room))) return [];
    if (!run.objectOffer(t.placementId)?.fresh) return [];
    const attemptId = `object:${t.placementId}:${weekday}`;
    const step: PlanStep = { kind: "object", placementId: t.placementId, attemptId };
    return [{ step, by }];
  });
}

/** The best thing to do now. */
export function nextStep(run: WorkWeekRun, ctx: PlanContext): PlanStep {
  if (run.belowMinimum) return { kind: "day-over" };
  const open = (s: PlanStep): boolean => !ctx.skip?.has(stepKey(s));
  const meeting = meetingStep(run, ctx);
  if (meeting && open(meeting)) return meeting;
  const { minute } = today(run);
  if (minute >= DAY_END) return { kind: "day-over" };
  const aims = aimsOf(run);
  const goals: Goals = {
    ...aims,
    everything: ctx.all === true || aims.everything,
    stuck: stuck(run, ctx, aims),
  };
  const all = [
    ...gameSteps(run, ctx, goals),
    ...attemptSteps(run, ctx, goals),
    ...computerSteps(run, ctx, goals),
    ...npcSteps(run, ctx, goals),
  ].filter((c) => open(c.step));
  // Deadlines of a later day are all equally far off: then only the distance counts.
  const urgency = (c: Candidate): number => Math.min(c.by, weekMinute(today(run).day, DAY_END));
  const distance = (s: PlanStep): number => ctx.distance?.(s) ?? 0;
  const extra = (c: Candidate): number => Number(c.extra ?? false);
  const last = (c: Candidate): number => Number(c.favor !== undefined);
  all.sort(
    (a, b) =>
      last(a) - last(b) ||
      urgency(a) - urgency(b) ||
      extra(a) - extra(b) ||
      (b.favor ?? 0) - (a.favor ?? 0) ||
      distance(a.step) - distance(b.step),
  );
  if (all[0]) return all[0].step;
  const next = nextEvent(run, ctx);
  const home: PlanStep = { kind: "computer", action: { type: "leave-work" } };
  // Leaving work ends the day, so only once nothing else is on its way.
  if (next.until === DAY_END && run.goHome()?.ready && open(home)) return home;
  return { kind: "wait", ...next };
}

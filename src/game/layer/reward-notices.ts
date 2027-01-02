// The words of the notifications about mail, rewards and finds.
import type { WorkWeekRun } from "../../workweek";
import {
  APP_NAMES,
  basePp,
  type TalkDone,
  type TaskAttempt,
  type Unlocked,
  type EpicDefinition,
  signed,
  SOCIAL_AXES,
  type SocialAward,
  type MeetingDone,
  type TaskDefinition,
  type Discovered,
} from "../../workweek";
import { socialSummary } from "../chat";

/** "+8 EP, +5 PP": the EP only where the run pays it (SCR-1962). */
function earned(ep: number | undefined, ...rest: string[]): string {
  return [...(ep === undefined ? [] : [`+${String(ep)} EP`]), ...rest].join(", ");
}

/** The text of a task-completion notification: outcome and the EP and PP it earned (SCR-039). */
export function rewardNotice(a: TaskAttempt, challengePaid?: number, pays = true): string {
  const { title, reward } = a.offer.task;
  const ep = pays ? reward.ep : undefined;
  const paid = (words: string): string => (words === "" ? `${title}.` : `${title}: ${words}.`);
  if (a.offer.source === "object") return paid(earned(ep));
  // A Challenge says what a right answer or a solved game paid (SCR-1670).
  if (challengePaid !== undefined)
    return paid(earned(ep, ...(challengePaid > 0 ? [`+${String(challengePaid)} PP`] : [])));
  const reputation =
    reward.reputation && a.quality === 1 ? [`Reputation ${signed(reward.reputation)}`] : [];
  // A favor's social capital has a notice of its own (SCR-2250).
  if (a.offer.favor)
    return reputation.length > 0
      ? `Favor done: ${title}. Rewards: ${reputation.join()}.`
      : `Favor done: ${title}.`;
  const pp = `${signed(basePp(reward, a.score ?? a.quality ?? 0))} PP`;
  const rewards = earned(ep, pp, ...reputation);
  if (a.outcome === "failed") return `${title}: submitted, not solved. Earned ${rewards}.`;
  return `Task complete: ${title}. Rewards: ${rewards}.`;
}

/** The text of the notification for a finished work talk (it earned EP, no PP). */
export function talkNotice(t: TalkDone, pays = true): string {
  const rep = t.reputation === 0 ? [] : [`Reputation ${signed(t.reputation)}`];
  const rewards = earned(pays ? t.ep : undefined, ...rep);
  return `Work talk done with ${t.name}.${rewards === "" ? "" : ` Rewards: ${rewards}.`}`;
}

/** The text of the notification when a meeting question moves Reputation. */
export function meetingAnswerNotice(change: number): string {
  return `Meeting question answered: Reputation ${signed(change)}.`;
}

/** The text of the notification when a meeting is over, with its total rewards. */
export function meetingDoneNotice(d: MeetingDone, pays = true): string {
  const head = d.attended ? "Meeting complete" : "Meeting left early";
  const moved = d.reputation === 0 ? [] : [`Reputation ${signed(d.reputation)}`];
  const rewards = earned(pays ? d.ep : undefined, `${signed(d.pp)} PP`, ...moved);
  return `${head}: ${d.meeting.title}. Rewards: ${rewards}.`;
}

/** The text of the notification for social capital gained or lost with an NPC. */
function socialNotice(name: string, award: SocialAward): string {
  return `Social capital with ${name}: ${socialSummary(award.scores)}.`;
}

/** The notification of an award, or undefined when no axis moved. */
export function socialAwardNotice(run: WorkWeekRun, award: SocialAward): string | undefined {
  if (SOCIAL_AXES.every((a) => award.scores[a] === 0)) return undefined;
  return socialNotice(run.view(award.npcId)?.name ?? award.npcId, award);
}

/** The text of the notification for discovering a room, a floor or all of a floor. */
export function discoveryNotice(d: Discovered): string {
  const what = {
    room: `Discovered ${d.name ?? "a room"}`,
    floor: `Discovered ${d.name ?? "a floor"}`,
    all: `All of ${d.name ?? "the floor"} discovered`,
  }[d.kind];
  return d.ep > 0 ? `${what}: +${String(d.ep)} EP.` : `${what}.`;
}

/** The text of the notification when doors or floors unlock, by time or as a reward. */
export function unlockNotice(u: Unlocked): string {
  const what = u.names.join(" and ");
  if (u.by === "time" || u.by === "accept" || u.by === "cheat") return `Now unlocked: ${what}.`;
  return `${u.by === "task" ? "Task" : "Talk"} reward: you unlocked ${what}.`;
}

/** The text of the notification when a chained task becomes available (SCR-360). */
export function openedNotice(t: TaskDefinition, where: string): string {
  return `Now available: ${t.title}. ${where}.`;
}

/** The text of the notification when the last task of an epic is finished (SCR-242). */
export function epicNotice(e: EpicDefinition, pays = true): string {
  // An epic may only open a door: then there is no reward to name.
  const ep = pays ? e.reward?.ep : undefined;
  const reward =
    e.reward && ((ep ?? 0) > 0 || e.reward.pp > 0)
      ? ` Epic reward: ${earned(ep, `${signed(e.reward.pp)} PP`)}.`
      : "";
  return `Epic complete: ${e.name}.${reward}`;
}

/** "New mail: …", or the world's own name for its Inbox. */
export function mailNotice(
  run: WorkWeekRun,
  fresh: readonly { readonly subject: string }[],
): string {
  const { inbox } = run.words.apps;
  const from = inbox === APP_NAMES.inbox ? "mail" : `in ${inbox}`;
  return `New ${from}: ${fresh.map((m) => m.subject).join(", ")}`;
}

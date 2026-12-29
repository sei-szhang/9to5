import {
  WEEKDAYS,
  type DialogueLine,
  type DialoguePrompt,
  type NpcOffer,
  type NpcPlacement,
  type TaskDefinition,
  type WorldFiles,
} from "../types";
import { onDay, type PersonLookInput } from "../../core";
import { deadlineMinute } from "../time";
import { lowAxes, objectiveDay, standingTargets, type StandingTargets } from "../objectives";
import { greetingPoolsFor, personalityLook, workPromptsFor } from "../personality";
import { boostedProbability, reputationHelpBoost } from "../help";
import { RunClock } from "./clock";
import {
  type BadgeKind,
  type NpcView,
  type Offer,
  type PromptRoll,
  type ReputationGate,
  type TalkReply,
  type TaskAttempt,
  type NpcRequirement,
} from "./types";
import { DAY_END, sample } from "./shared";

/** EP for the first talk with a person (SCR-1770). */
export const MET_EP = 1;

/**
 * What of `lines` can be said on `day` with the tasks in `done` finished: the lines of that day
 * (SCR-1061) and those earned by finished tasks (SCR-2510), else the ones that ask for neither.
 */
export function linesToday(
  lines: readonly DialogueLine[],
  day: number,
  done: ReadonlySet<string>,
): readonly DialogueLine[] {
  const fits = (l: DialogueLine): boolean =>
    (!l.days || onDay(l.days, day)) && (l.after?.every((id) => done.has(id)) ?? true);
  const timely = lines.filter((l) => (l.days ?? l.after) !== undefined && fits(l));
  return timely.length > 0 ? timely : lines.filter((l) => (l.days ?? l.after) === undefined);
}

/** A work talk answer with Reputation at stake that did not pay off. */
const backfired = (c: DialoguePrompt["choices"][number], won: boolean): boolean =>
  !won && (c.reward.reputation !== 0 || c.penalty.reputation !== 0);

/** Coworkers: what they offer, say and ask. */
export abstract class RunPeople extends RunClock {
  /** Implemented in the items layer. */
  abstract carried(): TaskAttempt[];

  protected personKeyOf(npcId: string): string[] {
    return this.files.setup.personBindings.filter((b) => b.npcId === npcId).map((b) => b.key);
  }

  protected gateOpen(g: { min?: number; max?: number } | undefined): boolean {
    return (
      (g?.min === undefined || this.reputation >= g.min) &&
      (g?.max === undefined || this.reputation <= g.max)
    );
  }

  protected slot(c: NpcPlacement): { day: number; key: string } {
    const { day } = this.today();
    return { day, key: `${c.id}/${String(day)}` };
  }

  /** The NPC's task offer for today (created once), if any. */
  private npcOffer(c: NpcPlacement): Offer | undefined {
    const { day, key } = this.slot(c);
    const entry = c.days[day % WEEKDAYS.length]?.offer;
    if (entry?.type !== "task") return undefined;
    const existing = this.offers.get(key);
    if (existing) return existing;
    const task = this.tasks.get(entry.taskId);
    if (
      !task ||
      !this.gateOpen(entry.reputation) ||
      deadlineMinute(this.graced(entry.deadline)) <= this.now
    )
      return undefined;
    // A chained task is not offered before the tasks it requires are finished (SCR-240).
    if (this.missingRequirements(task).length > 0) return undefined;
    const offer: Offer = {
      id: key,
      task,
      deadline: this.graced(entry.deadline),
      source: "npc",
      npcId: c.id,
      origin: this.files.peopleBank.people.find((p) => p.id === c.personId)?.name ?? "",
      status: "open",
    };
    this.offers.set(key, offer);
    return offer;
  }

  /** Whether `favor` would move something further toward one of `targets`. */
  private favorRaises(
    npcId: string,
    favor: TaskDefinition,
    targets: StandingTargets,
  ): { reputation: boolean; social: number } {
    const { reputation, capital } = favor.reward;
    const down = lowAxes(this.scenarioRules);
    const short = this.socialColors(npcId).filter((a) => {
      const target = targets.social[a];
      if (!capital || target === undefined) return false;
      return down.has(a) ? this.social[a] > target : this.social[a] < target;
    });
    const low = targets.reputation !== undefined && this.reputation < targets.reputation;
    return { reputation: !!reputation && low, social: short.length };
  }

  /**
   * The person's favor in this scenario: `favorLow` where one of their colors is asked to be low
   * (SCR-2340), else `favor`.
   */
  private favorTaskOf(c: NpcPlacement): TaskDefinition | undefined {
    const down = lowAxes(this.scenarioRules);
    const low = c.favorLow !== undefined && this.socialColors(c.id).some((a) => down.has(a));
    const id = low ? c.favorLow : c.favor;
    return id === undefined ? undefined : this.tasks.get(id);
  }

  /**
   * How many of today's unmet goals the NPC's favor raises; 0 once today needs no more goals
   * (SCR-2250).
   */
  favorHelpsToday(npcId: string): number {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const task = c && this.favorTaskOf(c);
    const { day } = this.today();
    const entry = objectiveDay(this.scenarioRules, day);
    if (!task || !entry) return 0;
    const met = this.dayReport(day);
    if (!met || met.met >= met.need) return 0;
    const open = entry.goals.filter((_, i) => met.goals[i]?.met === false);
    const targets = standingTargets({ objectives: [{ ...entry, goals: open }] }, day);
    const raises = this.favorRaises(npcId, task, targets);
    return Number(raises.reputation) + raises.social;
  }

  /**
   * Whether today's other primary goals are done, leaving only Reputation and social capital: all
   * of them, or as many as count on a day that asks for some of its goals (SCR-2270).
   */
  private otherGoalsDone(): boolean {
    const { day } = this.today();
    const goals = objectiveDay(this.scenarioRules, day)?.goals ?? [];
    const report = this.dayReport(day);
    if (!report) return true;
    const others = goals.flatMap((g, i) =>
      g.kind === "reputation" || g.kind === "social" || g.kind === "social-low"
        ? []
        : [report.goals[i]?.met === true],
    );
    return others.filter(Boolean).length >= Math.min(report.need, others.length);
  }

  /**
   * The NPC's favor, once today's other goals are done, while the run is short of a Reputation or
   * social goal from today on that it raises: one at a time, and as often as needed (SCR-2250).
   */
  private favorOffer(c: NpcPlacement): Offer | undefined {
    const task = this.favorTaskOf(c);
    if (!task || this.challenge || !this.otherGoalsDone()) return undefined;
    const { day } = this.today();
    const raises = this.favorRaises(c.id, task, standingTargets(this.scenarioRules, day));
    if (!raises.reputation && raises.social === 0) return undefined;
    const mine = [...this.offers.values()].filter((o) => o.favor && o.npcId === c.id);
    if (mine.some((o) => this.attempts.get(o.id)?.status === "active")) return undefined;
    const due = { day: WEEKDAYS[day % WEEKDAYS.length] ?? "fri", at: "17:00" };
    const open = mine.find((o) => o.status === "open" && o.deadline.day === due.day);
    if (open) return open;
    const offer: Offer = {
      id: `favor/${c.id}/${String(mine.length)}`,
      task,
      deadline: due,
      source: "npc",
      npcId: c.id,
      origin: this.files.peopleBank.people.find((p) => p.id === c.personId)?.name ?? "",
      status: "open",
      favor: true,
    };
    this.offers.set(offer.id, offer);
    return offer;
  }

  /** Today's work conversation prompt, frozen once offered; undefined when none is left. */
  protected conversation(c: NpcPlacement): { prompt: DialoguePrompt; ep: number } | undefined {
    const { day, key } = this.slot(c);
    const entry = c.days[day % WEEKDAYS.length]?.offer;
    if (entry?.type !== "conversation" || this.talked.has(key) || !this.gateOpen(entry.reputation))
      return undefined;
    const all = this.files.questionBank.reputation;
    if (entry.promptId !== undefined) {
      const named = all.find((p) => p.id === entry.promptId && !this.retired.has(p.id));
      return named && { prompt: this.withInsight(named), ep: entry.ep };
    }
    const frozen = this.prompts.get(key);
    if (frozen !== undefined && !this.retired.has(frozen)) {
      const p = all.find((x) => x.id === frozen);
      if (p) return { prompt: this.withInsight(p), ep: entry.ep };
    }
    // Meeting questions are not work talk, so they do not count as a person's own.
    const mine = workPromptsFor(
      all.filter((p) => !this.meetingPromptIds.has(p.id)),
      this.personOf(c).person,
    );
    const open = mine.filter((p) => !this.retired.has(p.id) && !this.pinnedPrompts.has(p.id));
    const pick = sample(open, 1, this.rng(`prompt:${key}:${frozen ?? ""}`))[0];
    if (!pick) return undefined;
    this.prompts.set(key, pick.id);
    return { prompt: this.withInsight(pick), ep: entry.ep };
  }

  /** The availability badge: task offer, work conversation, or ambient chat. */
  badge(npcId: string): BadgeKind {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c) return "ambient";
    const offer = this.npcOffer(c);
    if (offer?.status === "open" && this.canAccept(offer.id)) return "task";
    if (this.npcMeeting(c)) return "meeting";
    if (this.today().minute < DAY_END && this.conversation(c)) return "conversation";
    return "ambient";
  }

  /** The work talk the panel offers beside a meeting invitation or on its own. */
  private openConversation(c: NpcPlacement, badge: BadgeKind) {
    return this.today().minute < DAY_END && badge !== "task" ? this.conversation(c) : undefined;
  }

  /** Everything the NPC panel shows (the ambient line comes from {@link nextAmbient}). */
  view(npcId: string): NpcView | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c) return undefined;
    const { person, personality } = this.personOf(c);
    const badge = this.badge(npcId);
    const conv = this.openConversation(c, badge);
    const meeting = this.npcMeeting(c);
    const offer = this.npcOffer(c);
    const keys = new Set(this.personKeyOf(npcId));
    const talkTasks = this.activeAttempts().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "talk" && keys.has(act.personKey);
    });
    const offerOpen = offer?.status === "open" && this.canAccept(offer.id);
    const favor = this.favorOffer(c);
    const { gate, closed } = this.shownGate(c, offerOpen || conv !== undefined);
    return {
      placement: c,
      ...this.identity(c, person),
      personality,
      badge,
      prompt: conv?.prompt,
      promptOdds: conv ? this.oddsOf(c, conv.prompt) : {},
      promptHelped: conv ? this.promptBoost.has(this.slot(c).key) : false,
      gateHint: this.gateHint(closed),
      gate,
      conversationEp: conv?.ep,
      offer: offerOpen ? offer : undefined,
      favor: favor && this.canAccept(favor.id) ? favor : undefined,
      meetingOffer: meeting ? this.meetingEntry(meeting.id) : undefined,
      talkTasks,
      turnInTasks: this.carried().filter((a) => {
        const act = a.offer.task.activity;
        return act.type === "fetch" && keys.has(act.recipientKey);
      }),
    };
  }

  /** An NPC's portrait header, without opening anything with them (SCR-2460). */
  face(npcId: string): Pick<NpcView, "name" | "title" | "look" | "personality"> | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c) return undefined;
    const { person, personality } = this.personOf(c);
    return { ...this.identity(c, person), personality };
  }

  /** Who the NPC dialog is about: the portrait header's facts. */
  private identity(
    c: NpcPlacement,
    person: WorldFiles["peopleBank"]["people"][number] | undefined,
  ): { name: string; title: string; look: PersonLookInput | undefined } {
    return { name: person?.name ?? c.id, title: person?.title ?? "", look: person?.person };
  }

  /** Reward chance (percent) of each choice today, with the help boost if help was used. */
  private oddsOf(c: NpcPlacement, prompt: DialoguePrompt): Record<string, number> {
    const boost = this.promptBoost.get(this.slot(c).key) ?? 0;
    const odds: Record<string, number> = {};
    for (const ch of prompt.choices) {
      odds[ch.id] = Math.round(boostedProbability(ch.reward.percent / 100, boost) * 100);
    }
    return odds;
  }

  /**
   * What this NPC has today behind a Reputation requirement, met or not, for the Directory
   * (SCR-2492). Only what a met requirement would put on the table: not a talk already had, a task
   * already taken or a meeting already answered.
   */
  requirements(npcId: string): NpcRequirement[] {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c) return [];
    const { day } = this.slot(c);
    const entry = c.days[day % WEEKDAYS.length];
    const out: NpcRequirement[] = [];
    const add = (what: NpcRequirement["what"], g: Parameters<typeof this.gateOpen>[0]): void => {
      if (g) out.push({ what, min: g.min, max: g.max, met: this.gateOpen(g) });
    };
    if (entry?.offer && this.stillOpen(c, entry.offer))
      add(entry.offer.type === "task" ? "task" : "talk", entry.offer.reputation);
    const invite = entry?.meetingOffer;
    const m = invite && this.meeting(invite.meetingCandidateId);
    if (m?.day === day && this.canAcceptMeeting(m.id)) add("meeting", invite?.reputation);
    return out;
  }

  /** Whether today's offer or work talk is still to be had, whatever Reputation it asks. */
  private stillOpen(c: NpcPlacement, offer: NpcOffer): boolean {
    const { key } = this.slot(c);
    if (offer.type === "conversation")
      return !this.talked.has(key) && this.today().minute < DAY_END;
    const task = this.tasks.get(offer.taskId);
    if (!task || this.missingRequirements(task).length > 0) return false;
    const made = this.offers.get(key);
    return made ? made.status === "open" : deadlineMinute(offer.deadline) > this.now;
  }

  /** Today's and the coming days' Reputation requirements with this NPC, in day order. */
  private gates(c: NpcPlacement): ReputationGate[] {
    const first = this.today().day % WEEKDAYS.length;
    const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    return c.days.slice(first).flatMap((d, i) => {
      const entry = d.offer;
      const g = entry?.reputation;
      if (!entry || !g) return [];
      return [
        {
          min: g.min,
          max: g.max,
          day: i === 0 ? "Today" : (names[first + i] ?? d.day),
          what: entry.type === "task" ? ("task offer" as const) : ("work talk" as const),
          met: this.gateOpen(g),
        },
      ];
    });
  }

  /**
   * The requirement the dialog draws: today's, while it is closed or what it gates is on the
   * table, else the next closed one (which the hint names).
   */
  private shownGate(
    c: NpcPlacement,
    onTable: boolean,
  ): { gate: ReputationGate | undefined; closed: ReputationGate | undefined } {
    const gates = this.gates(c);
    const today = gates.find((g) => g.day === "Today");
    const closed = gates.find((g) => !g.met);
    return { gate: today && (!today.met || onTable) ? today : closed, closed };
  }

  /**
   * "More from this person at another Reputation": names the day of the next closed entry, so a
   * requirement for a later day is not mistaken for today's (SCR-080, SCR-302).
   */
  private gateHint(g: ReputationGate | undefined): string | undefined {
    if (!g) return undefined;
    const need =
      g.min !== undefined && this.reputation < g.min
        ? `a Reputation of ${String(g.min)} or more`
        : `a Reputation of ${String(g.max)} or less`;
    return `${g.day}'s ${g.what} from here needs ${need}. Yours is ${String(Math.round(this.reputation))}.`;
  }

  /**
   * Reputation-question help (SCR-080): raises the chance of every positive outcome of today's
   * prompt by a random 5 to 25 points. Starts the cooldown. Once per prompt.
   * Returns the boost, or undefined when nothing happened.
   */
  helpPrompt(npcId: string): number | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c || this.today().minute >= DAY_END || !this.help.ready) return undefined;
    if (!this.conversation(c)) return undefined;
    const { key } = this.slot(c);
    if (this.promptBoost.has(key)) return undefined;
    const boost = reputationHelpBoost(this.rng(`help:${key}:${String(this.helpUses)}`));
    this.promptBoost.set(key, boost);
    this.spendHelp();
    this.changed();
    return boost;
  }

  protected personOf(c: NpcPlacement): {
    person: WorldFiles["peopleBank"]["people"][number] | undefined;
    personality: { label: string; color: string };
  } {
    const person = this.files.peopleBank.people.find((p) => p.id === c.personId);
    const p = this.files.peopleBank.personalities.find((x) => x.id === person?.personalityId);
    return { person, personality: personalityLook(p) };
  }

  /** The NPC's next ambient line, from a stream of its own (it changes no other draw). */
  nextAmbient(npcId: string): DialogueLine | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c ? this.ambientLine(c) : undefined;
  }

  /**
   * The NPC's greeting for today, drawn from their own pools or their personality's on a stream of the run seed and the
   * day (no LLM, SCR-170); undefined when they do not greet or have no greeting pool.
   */
  greetingLine(npcId: string): DialogueLine | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c?.greets) return undefined;
    const { person } = this.personOf(c);
    const pools = greetingPoolsFor(this.files.dialogueBank, person);
    const { day } = this.today();
    const lines = linesToday(
      pools.flatMap((p) => p.lines),
      day,
      this.finishedTaskIds(),
    );
    return sample(lines, 1, this.rng(`greet:${c.id}:${String(day)}`))[0];
  }

  private ambientLine(c: NpcPlacement): DialogueLine | undefined {
    const pool = this.files.dialogueBank.linePools.find((p) => p.id === c.ambientPoolId);
    const n = this.ambientCount.get(c.id) ?? 0;
    this.ambientCount.set(c.id, n + 1);
    return this.lineOf(pool?.lines, `ambient:${c.id}:${String(n)}`);
  }

  /** One of a pool's lines for today, drawn on the stream `event`. */
  private lineOf(lines: readonly DialogueLine[] = [], event: string): DialogueLine | undefined {
    const today = linesToday(lines, this.today().day, this.finishedTaskIds());
    return sample(today, 1, this.rng(event))[0];
  }

  /**
   * Answers today's work conversation: rolls the choice's reward or penalty, applies it
   * (clamped), retires the
   * prompt for the run, earns the conversation's EP and returns a follow-up line.
   */
  answerPrompt(npcId: string, choiceId: string): TalkReply | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c || this.talkingIsOver()) return undefined;
    const conv = this.conversation(c);
    const choice = conv?.prompt.choices.find((x) => x.id === choiceId);
    if (!conv || !choice) return undefined;
    const { key } = this.slot(c);
    // Reward on a roll under the chance, else penalty.
    const { percent, won } = this.promptRoll(key, c, conv.prompt, choice);
    const raw = won ? choice.reward.reputation : choice.penalty.reputation;
    const delta = this.softened(raw);
    this.talked.add(key);
    this.retired.add(conv.prompt.id);
    this.choices.set(conv.prompt.id, choice.id);
    const before = this.reputation;
    this.changeReputation(raw);
    // A finished conversation earns its own EP and no PP (gameplay-design "Rewards").
    const ep = this.earn({ day: this.today().day, ep: conv.ep, pp: 0, source: `talk:${key}` });
    const pool = this.files.dialogueBank.linePools.find((p) => p.id === conv.prompt.followUpPoolId);
    const line = this.lineOf(pool?.lines, `follow:${key}`);
    const who = this.files.peopleBank.people.find((p) => p.id === c.personId)?.name ?? c.id;
    for (const fn of this.talkListeners)
      fn({
        npcId: c.id,
        name: who,
        ep,
        reputation: this.reputation - before,
        backfired: backfired(choice, won),
      });
    const ids = choice.reward.unlock ?? [];
    const unlocked = won ? this.access.unlock(ids, "talk") : undefined;
    this.changed();
    this.announce(unlocked);
    const access = this.access.resultText(ids, won);
    return { line, delta, won, percent, ...(access ? { access } : {}) };
  }

  /**
   * The roll {@link answerPrompt} would make for this answer, without applying it: the dialog
   * shows the roll before it counts (SCR-2240).
   */
  rollPrompt(npcId: string, choiceId: string): PromptRoll | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c || this.talkingIsOver()) return undefined;
    const conv = this.conversation(c);
    const choice = conv?.prompt.choices.find((x) => x.id === choiceId);
    return conv && choice && this.promptRoll(this.slot(c).key, c, conv.prompt, choice);
  }

  /** Rolls the reward chance (raised by help) on a stream of the run seed. */
  private promptRoll(
    key: string,
    c: NpcPlacement,
    prompt: DialoguePrompt,
    choice: DialoguePrompt["choices"][number],
  ): PromptRoll {
    const percent = this.oddsOf(c, prompt)[choice.id] ?? choice.reward.percent;
    const roll = this.rng(`roll:${key}:${choice.id}`).next() * 100;
    return { roll, percent, won: roll < percent };
  }

  /** No work talk is answered after 17:00, or once the run is lost (SCR-1450). */
  private talkingIsOver(): boolean {
    return this.lost || this.today().minute >= DAY_END;
  }

  /** Confirms a talk task's objective with its NPC (separate from the daily slot). */
  confirmTalk(attemptId: string): boolean {
    const a = this.attempts.get(attemptId);
    if (!this.canProgress(a) || a.offer.task.activity.type !== "talk") return false;
    this.finish(a, 1, "done");
    return true;
  }

  // --- People the player has met: talked with (SCR-1770) ---

  /** Whether the player has talked with this NPC in this run. */
  hasMet(npcId: string): boolean {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c !== undefined && this.met.has(c.personId);
  }

  /** A talk with NPC `npcId`; the first one with a person pays {@link MET_EP}. */
  meet(npcId: string): void {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c || this.met.has(c.personId)) return;
    this.met.add(c.personId);
    const name = this.personName(npcId);
    const ep = this.earn({
      day: this.today().day,
      ep: MET_EP,
      pp: 0,
      source: `met:${c.personId}`,
    });
    for (const fn of this.metListeners) fn({ name, ep });
    this.changed();
  }

  /** Calls `fn` for each person met; returns the unsubscribe. */
  onMet(fn: (m: { name: string; ep: number }) => void): () => void {
    this.metListeners.add(fn);
    return () => this.metListeners.delete(fn);
  }

  // --- People the player has seen (SCR-670) ---

  /** Notes NPCs the player shares a room with; their personality type is then known. */
  see(npcIds: Iterable<string>): void {
    let added = false;
    for (const id of npcIds) {
      const c = this.files.setup.npcPlacements.find((x) => x.id === id);
      if (!c || this.seen.has(c.personId)) continue;
      this.seen.add(c.personId);
      added = true;
    }
    if (added) this.changed();
  }
}

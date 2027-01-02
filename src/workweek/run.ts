import { NO_LEAD, zeroScores } from "./social";
import { workPromptsFor } from "./personality";
import { WEEKDAYS, type DialoguePrompt } from "./types";
import { RunEpics } from "./run/epics";
import { type MeetingState, type RunSnapshot, type TaskAttempt } from "./run/types";

/**
 * One Work Week run (Work Week 1.1 rules): Inbox delivery, offers and their deadlines, task
 * attempts with trivia and Sudoku state, NPC badges and work conversations. Time comes in
 * through {@link advance}; every random choice uses a stream seeded by the run seed and the
 * logical event (offer id, npc/day), so unrelated actions never change it. Pure: no DOM.
 */
export class WorkWeekRun extends RunEpics {
  private bestReputation: number | undefined;

  /**
   * The highest Reputation this run can reach: the start plus the best result of every work talk
   * and meeting question, within the rules' maximum. The player's face spans the minimum to this
   * (SCR-1780).
   */
  get reachableReputation(): number {
    if (this.bestReputation !== undefined) return this.bestReputation;
    const all = this.files.questionBank.reputation;
    const byId = new Map(all.map((p) => [p.id, p]));
    const best = (prompts: readonly (DialoguePrompt | undefined)[]): number =>
      Math.max(
        0,
        ...prompts.flatMap((p) =>
          p
            ? [...p.choices, ...(p.insight ? [p.insight] : [])].map((c) => c.reward.reputation)
            : [],
        ),
      );
    const work = all.filter(
      (p) => !this.meetingPromptIds.has(p.id) && !this.pinnedPrompts.has(p.id),
    );
    let total = this.startReputation;
    for (const c of this.files.setup.npcPlacements)
      for (let day = 0; day < this.dayCount; day += 1) {
        const entry = c.days[day % WEEKDAYS.length]?.offer;
        if (entry?.type !== "conversation") continue;
        total += best(
          entry.promptId === undefined
            ? workPromptsFor(work, this.personOf(c).person)
            : [byId.get(entry.promptId)],
        );
      }
    for (const m of this.meetings) for (const id of m.promptIds) total += best([byId.get(id)]);
    this.bestReputation = Math.min(this.files.rules.reputation.max, total);
    return this.bestReputation;
  }

  /** Auto play has taken away the run's gains: nothing more is recorded or found (SCR-1783). */
  get gainsOff(): boolean {
    return this.autoplayed && !this.cheats.has("auto") && !this.cheats.has("win");
  }

  /** A deep copy of the run's state (a save point at a day boundary, SCR-039). */
  snapshot(): RunSnapshot {
    return structuredClone({
      inbox: this.inbox,
      offers: this.offers,
      attempts: this.attempts,
      objectGames: this.objectGames,
      reputation: this.reputation,
      now: this.now,
      delivered: this.delivered,
      retired: this.retired,
      prompts: this.prompts,
      promptBoost: this.promptBoost,
      talked: this.talked,
      socialHints: this.socialHints,
      ambientCount: this.ambientCount,
      earnings: this.earnings,
      inventory: this.inventory,
      entered: this.entered,
      picked: this.picked,
      kept: this.kept,
      aiMessages: this.aiMessages,
      autoplayed: this.autoplayed,
      social: this.social,
      capitalLead: this.capitalLead,
      socialAwards: this.socialAwards,
      seen: this.seen,
      met: this.met,
      meetingStates: this.meetingStates,
      choices: this.choices,
      lowReputation: this.lowReputation,
      lost: this.lost,
      misses: this.misses,
      won: this.won,
      trophiesGone: this.trophiesGone,
      helpByDay: this.helpByDay,
      helpFullAt: this.helpFullAt,
      teleportReady: this.teleportReady,
      checkedIn: this.checkedIn,
      seenPictures: this.seenPictures,
      unlocked: new Set(this.access.unlocked),
    });
  }

  /** Puts the run back to a {@link snapshot}; the snapshot itself stays reusable. */
  restore(snapshot: RunSnapshot): void {
    const s = structuredClone(snapshot);
    this.restoreChallenge(s);
    const refill = <K, V>(into: Map<K, V>, from: Map<K, V>): void => {
      into.clear();
      for (const [k, v] of from) into.set(k, v);
    };
    const reset = <T>(into: Set<T>, from: Set<T>): void => {
      into.clear();
      for (const v of from) into.add(v);
    };
    this.inbox.splice(0, this.inbox.length, ...s.inbox);
    this.earnings.splice(0, this.earnings.length, ...s.earnings);
    this.inventory.splice(0, this.inventory.length, ...(s.inventory ?? []));
    this.restoreExploration(s);
    reset(this.kept, s.kept ?? new Set<string>());
    refill(this.offers, s.offers);
    refill(this.attempts, s.attempts);
    refill(this.objectGames, s.objectGames ?? new Map<string, TaskAttempt>());
    refill(this.prompts, s.prompts);
    refill(this.promptBoost, s.promptBoost);
    refill(this.ambientCount, s.ambientCount);
    reset(this.delivered, s.delivered);
    reset(this.retired, s.retired);
    reset(this.talked, s.talked);
    reset(this.socialHints, s.socialHints);
    this.reputation = s.reputation;
    this.now = s.now;
    this.aiMessages = s.aiMessages;
    this.autoplayed = s.autoplayed ?? false;
    this.social = s.social ?? zeroScores();
    this.capitalLead = s.capitalLead ?? NO_LEAD;
    this.socialAwards.splice(0, this.socialAwards.length, ...(s.socialAwards ?? []));
    this.restorePeople(s);
    refill(this.meetingStates, s.meetingStates ?? new Map<string, MeetingState>());
    refill(this.choices, s.choices ?? new Map<string, string>());
    refill(this.lowReputation, s.lowReputation ?? new Map<number, number>());
    refill(this.helpByDay, s.helpByDay ?? new Map<number, number>());
    this.restorePerks(s);
    reset(this.checkedIn, s.checkedIn ?? new Set<number>());
    reset(this.seenPictures, s.seenPictures ?? new Set<string>());
    this.access.restore(s.unlocked ?? []);
    this.access.advance(this.now);
    this.lastStatus.clear();
    this.syncMeetings(false);
    this.changed();
  }

  /** Puts back a Challenge's misses; the next draws of questions are new ones. */
  private restoreChallenge(s: RunSnapshot): void {
    this.round += 1;
    this.misses = s.misses ?? 0;
    this.won = s.won ?? false;
    this.trophiesGone.clear();
    for (const id of s.trophiesGone ?? []) this.trophiesGone.add(id);
  }

  /** Puts back the hint and teleport cooldowns and whether the run is lost. */
  private restorePerks(s: RunSnapshot): void {
    this.helpFullAt = s.helpFullAt ?? 0;
    this.teleportReady.clear();
    for (const [id, at] of s.teleportReady ?? []) this.teleportReady.set(id, at);
    this.lost = s.lost ?? false;
  }

  /** Puts back who the player has seen and met. */
  private restorePeople(s: RunSnapshot): void {
    for (const [into, from] of [
      [this.seen, s.seen],
      [this.met, s.met],
    ] as const) {
      into.clear();
      for (const id of from ?? []) into.add(id);
    }
  }

  /** Puts back the rooms entered and collectibles picked up; the player's room is found again. */
  private restoreExploration(s: RunSnapshot): void {
    this.playerRoom = undefined;
    this.entered.clear();
    for (const key of s.entered ?? []) this.entered.add(key);
    this.picked.clear();
    for (const id of s.picked ?? []) this.picked.add(id);
  }
}

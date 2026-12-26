import { type ScenarioRules } from "../objectives";
import { type NpcPlacement, type WorldFiles } from "../types";
import {
  socialPreset,
  socialQuestionsFor,
  type Person,
  type PersonalityLook,
} from "../personality";
import {
  SOCIAL_AWARD_CAP,
  SOCIAL_AXES,
  addScores,
  askSocialQuestion,
  boundScores,
  dampenHalo,
  hasResults,
  nextLead,
  presetRanges,
  rangesFor,
  rollScores,
  spanOf,
  type AskedSocialQuestion,
  type SocialAward,
  type SocialAxis,
  type SocialRange,
  type SocialRanges,
  type SocialScores,
  zeroScores,
} from "../social";
import { SOCIAL_MARKS, markPassed, strongest } from "../thoughts";
import { RunState } from "./state";

/** The scores with every loss turned into 0. */
const withoutLosses = (s: SocialScores): SocialScores =>
  Object.fromEntries(SOCIAL_AXES.map((a) => [a, Math.max(0, s[a])])) as SocialScores;

/** Social capital. */
export abstract class RunSocial extends RunState {
  /** Implemented in the help layer. */
  protected abstract changed(): void;
  /** Implemented in the perks layer. */
  abstract get challenge(): ScenarioRules["challenge"];
  /** Implemented in the people layer. */
  protected abstract personOf(c: NpcPlacement): {
    person: WorldFiles["peopleBank"]["people"][number] | undefined;
    personality: { label: string; color: string };
  };

  /** The NPC's personality type, or undefined while the player has not seen them. */
  knownPersonality(npcId: string): PersonalityLook | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c && this.seen.has(c.personId) ? this.personOf(c).personality : undefined;
  }

  // --- Social capital (round-3 item 37, SCR-090) ---

  /**
   * "Test social interaction" awards NPC `npcId` has given this run (0..3: the circles
   * over their head). AI chat awards do not count here (SCR-671).
   */
  socialCount(npcId: string): number {
    const answered = this.socialAwards.filter(
      (a) => a.npcId === npcId && a.source === "test",
    ).length;
    return answered + (this.socialSkips.get(npcId) ?? 0);
  }

  /** Scored social questions per NPC in a run: one more with Networker. */
  get socialCap(): number {
    return SOCIAL_AWARD_CAP + (this.hasPerk("networker") ? 1 : 0);
  }

  /** True once today's chat with this NPC has been scored. */
  chatScoredToday(npcId: string): boolean {
    const { day } = this.today();
    return this.socialAwards.some((a) => a.npcId === npcId && a.source === "llm" && a.day === day);
  }

  /** True while an AI chat with this NPC can still be scored today. */
  canAwardSocial(npcId: string): boolean {
    // A Challenge has no chat bonus.
    return !this.challenge && !this.chatScoredToday(npcId);
  }

  /** The person and personality behind an NPC, for their social capital ranges. */
  private socialOf(
    npcId: string,
    byResult = false,
  ): { person: Person | undefined; preset: Partial<SocialRanges> } {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const person = this.files.peopleBank.people.find((p) => p.id === c?.personId);
    const type = this.files.peopleBank.personalities.find((x) => x.id === person?.personalityId);
    return { person, preset: socialPreset(type, byResult) };
  }

  /**
   * The NPC's three preset ranges per axis (defaults where the people bank gives none).
   * `byResult`: for a question whose answers say how they land, good, okay and poor.
   */
  socialRanges(npcId: string, byResult = false): SocialRanges {
    return presetRanges(this.socialOf(npcId, byResult).preset);
  }

  /**
   * Per axis, the lowest to the highest the NPC's questions can give: the range an AI chat
   * with them is scored in (SCR-873).
   */
  socialSpan(npcId: string): Record<SocialAxis, SocialRange> {
    const pool = socialQuestionsFor(this.files.questionBank.social, this.socialOf(npcId).person);
    const kinds = new Set(pool.map(hasResults));
    if (kinds.size === 0) kinds.add(false);
    return spanOf([...kinds].map((byResult) => this.socialRanges(npcId, byResult)));
  }

  /** What the NPC said to the player's latest answer, if the bank gives that answer a reply. */
  socialReply(npcId: string): string | undefined {
    const last = this.socialAwards.findLast((a) => a.npcId === npcId && a.question)?.question;
    return this.files.questionBank.social
      .find((q) => q.id === last?.id)
      ?.answers.find((a) => a.id === last?.answerId)?.reply;
  }

  /** The player's messages that earned this NPC's earlier LLM awards (anti-spam context). */
  socialTexts(npcId: string): string[] {
    return this.socialAwards
      .filter((a) => a.npcId === npcId && a.text !== undefined)
      .map((a) => a.text ?? "");
  }

  private recordSocial(given: SocialAward): SocialAward {
    // Social Butterfly: social capital never drops (SCR-1750).
    const award = this.hasPerk("projecting-voice")
      ? { ...given, scores: withoutLosses(given.scores) }
      : given;
    const before = this.social;
    this.social = addScores(this.social, award.scores);
    this.socialAwards.push(award);
    this.capitalLead = nextLead(this.capitalLead, before, this.social, this.socialAwards.length);
    this.changed();
    for (const fn of this.socialListeners) fn(award);
    const passed = strongest(
      SOCIAL_AXES.flatMap((a) => {
        const mark = markPassed(SOCIAL_MARKS, before[a], this.social[a]);
        return mark === undefined ? [] : [{ topic: a, mark }];
      }),
    );
    if (passed) this.think(passed);
    return award;
  }

  /**
   * "Test social interaction" (no LLM): answer `answerIndex` (0..2) of {@link socialQuestion}
   * rolls the award from the preset range that answer is mapped to, with a stream seeded by the
   * run seed; applies it and returns it. Undefined once the NPC has awarded three times.
   */
  testSocial(npcId: string, answerIndex: number): SocialAward | undefined {
    const asked = this.socialQuestion(npcId);
    if (!asked) return undefined;
    const answer = asked.question.answers[answerIndex];
    if (!answer) return undefined;
    const n = this.socialCount(npcId);
    const ranges = rangesFor(
      this.socialRanges(npcId, hasResults(asked.question)),
      asked.rangeOf[answerIndex] ?? 0,
    );
    const scores = rollScores(ranges, this.rng(`social:${npcId}:${String(n)}`));
    const { day } = this.today();
    return this.recordSocial({
      npcId,
      day,
      minute: this.now,
      source: "test",
      scores,
      ranges,
      question: { id: asked.question.id, answerId: answer.id },
    });
  }

  /**
   * The question "Test social interaction" asks next (SCR-160): drawn from the world's social
   * question bank on the run seed: the NPC's own questions, else their type's, else the ones
   * for anyone (SCR-800). An answer rolls from the range its result names, else from one by chance.
   * Undefined for an unknown NPC or once they have awarded three times.
   */
  socialQuestion(npcId: string): AskedSocialQuestion | undefined {
    if (!this.files.setup.npcPlacements.some((c) => c.id === npcId)) return undefined;
    const n = this.socialCount(npcId);
    if (n >= this.socialCap) return undefined;
    return askSocialQuestion(
      socialQuestionsFor(this.files.questionBank.social, this.socialOf(npcId).person),
      n,
      this.rng(`socialq:${npcId}`),
      this.rng(`socialmap:${npcId}:${String(n)}`),
    );
  }

  /**
   * Applies an LLM score of the player's message `text` (already validated): the anti-halo guard,
   * then the NPC's span. An all-zero score is "not enough to judge" and leaves today's chat
   * open. Undefined when today's chat with this NPC was already scored or the score was
   * neutral.
   */
  awardSocial(npcId: string, scores: SocialScores, text: string): SocialAward | undefined {
    if (!this.files.setup.npcPlacements.some((c) => c.id === npcId)) return undefined;
    if (!this.canAwardSocial(npcId)) return undefined;
    const ranges = this.socialSpan(npcId);
    const s = boundScores(dampenHalo(scores), ranges);
    if (SOCIAL_AXES.every((a) => s[a] === 0)) return undefined;
    return this.recordSocial({
      npcId,
      day: this.today().day,
      minute: this.now,
      source: "llm",
      scores: s,
      ranges,
      text,
    });
  }

  /** The change of each axis on 0-based weekday `day` (the end-of-day scorecard). */
  socialOnDay(day: number): Record<SocialAxis, number> {
    const out = zeroScores();
    for (const a of this.socialAwards)
      if (a.day === day) for (const k of SOCIAL_AXES) out[k] += a.scores[k];
    return out;
  }
}

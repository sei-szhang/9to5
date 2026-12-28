import { lowAxes, standingTargets } from "../objectives";
import { type ScenarioRules } from "../objectives";
import { WEEKDAY_KEYS } from "../../core";
import { type NpcPlacement, type WorldFiles } from "../types";
import { chatSpan, colorsOf, socialQuestionsFor, type PersonalityLook } from "../personality";
import {
  ODDS_JITTER,
  SOCIAL_AWARD_CAP,
  SOCIAL_AXES,
  addScores,
  askSocialQuestion,
  boundScores,
  dampenHalo,
  drawStakes,
  hintedStakes,
  nextLead,
  rollSocial,
  socialOdds,
  type AskedSocialQuestion,
  type SocialAward,
  type SocialAxis,
  type SocialOdds,
  type SocialRange,
  type SocialScores,
  zeroScores,
} from "../social";
import { SOCIAL_MARKS, markPassed, strongest } from "../thoughts";
import { RunState } from "./state";

/** The scores with every loss turned into 0. */
const onlyHelpful = (s: SocialScores, low: ReadonlySet<SocialAxis>): SocialScores => {
  const out = zeroScores();
  for (const a of SOCIAL_AXES) out[a] = low.has(a) ? Math.min(0, s[a]) : Math.max(0, s[a]);
  return out;
};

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

  /** False until the scenario's first day of social interaction (SCR-2420). */
  get socialOpen(): boolean {
    const from = this.scenarioRules.socialFrom;
    return from === undefined || this.today().day >= WEEKDAY_KEYS.indexOf(from);
  }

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
    return !this.challenge && this.socialOpen && !this.chatScoredToday(npcId);
  }

  /** The person behind an NPC and their personality type. */
  private socialOf(npcId: string) {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const person = this.files.peopleBank.people.find((p) => p.id === c?.personId);
    const type = this.files.peopleBank.personalities.find((x) => x.id === person?.personalityId);
    return { person, type };
  }

  /** The colors the NPC's type stands for. */
  socialColors(npcId: string): readonly SocialAxis[] {
    return colorsOf(this.socialOf(npcId).type);
  }

  /**
   * Whether a loss is what helps with this NPC: one of their colors has a low goal and none has
   * a high one (SCR-2340).
   */
  leansLow(npcId: string): boolean {
    const colors = this.socialColors(npcId);
    const low = lowAxes(this.scenarioRules);
    const high = standingTargets(this.scenarioRules, 0).social;
    return colors.some((a) => low.has(a)) && !colors.some((a) => !low.has(a) && a in high);
  }

  /** Per axis, how far an AI chat with the NPC may move it (SCR-873). */
  socialSpan(npcId: string): Record<SocialAxis, SocialRange> {
    return chatSpan(this.socialOf(npcId).type);
  }

  /** The key of the question the NPC asks now, for what was done to it. */
  protected socialKey(npcId: string): string {
    return `${npcId}:${String(this.socialCount(npcId))}`;
  }

  /** Whether a hint was used on the question the NPC asks now. */
  socialHinted(npcId: string): boolean {
    return this.socialHints.has(this.socialKey(npcId));
  }

  /**
   * What each answer of the question asked now gains or loses on the color it lands on
   * (SCR-1940), after a hint; with Social Butterfly a loss is 0.
   */
  socialAnswerStakes(npcId: string): readonly number[] | undefined {
    if (!this.socialQuestion(npcId)) return undefined;
    const drawn = drawStakes(this.rng(`socialstake:${this.socialKey(npcId)}`));
    const stakes = this.socialHinted(npcId) ? hintedStakes(drawn, this.leansLow(npcId)) : drawn;
    if (!this.hasPerk("projecting-voice")) return stakes;
    const down = this.leansLow(npcId);
    return stakes.map((n) => (down ? Math.min(0, n) : Math.max(0, n)));
  }

  /** Each answer's chance of landing on each color, for the question asked now (SCR-1830). */
  socialAnswerOdds(npcId: string): readonly SocialOdds[] | undefined {
    const asked = this.socialQuestion(npcId);
    if (!asked) return undefined;
    const colors = this.socialColors(npcId);
    const key = this.socialKey(npcId);
    return asked.landsAs.map((result, i) => {
      const jitter = this.rng(`socialodds:${key}:${String(i)}`).int(-ODDS_JITTER, ODDS_JITTER);
      return socialOdds(colors, result, jitter);
    });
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

  protected recordSocial(given: SocialAward): SocialAward {
    // Social Butterfly: social capital never moves the wrong way (SCR-1750, SCR-2340).
    const award = this.hasPerk("projecting-voice")
      ? { ...given, scores: onlyHelpful(given.scores, lowAxes(this.scenarioRules)) }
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
   * What answer `answerIndex` (0..2) of {@link socialQuestion} comes to, on a stream seeded by the
   * run seed, without applying it: the dialog shows the roll before it counts.
   */
  rollSocialAnswer(npcId: string, answerIndex: number): SocialAward | undefined {
    const asked = this.socialQuestion(npcId);
    const answer = asked?.question.answers[answerIndex];
    const odds = this.socialAnswerOdds(npcId)?.[answerIndex];
    const stake = this.socialAnswerStakes(npcId)?.[answerIndex];
    if (!asked || !answer || !odds || stake === undefined) return undefined;
    const { day } = this.today();
    return {
      npcId,
      day,
      minute: this.now,
      source: "test",
      ...rollSocial(odds, stake, this.rng(`social:${this.socialKey(npcId)}`)),
      odds,
      stake,
      question: { id: asked.question.id, answerId: answer.id },
    };
  }

  /**
   * "Test social interaction" (no LLM): rolls the answer, applies it and returns it. Undefined once
   * the NPC has awarded three times.
   */
  testSocial(npcId: string, answerIndex: number): SocialAward | undefined {
    const award = this.rollSocialAnswer(npcId, answerIndex);
    return award && this.recordSocial(award);
  }

  /**
   * The question "Test social interaction" asks next (SCR-160): drawn from the world's social
   * question bank on the run seed: the NPC's own questions, else their type's, else the ones
   * for anyone (SCR-800). An answer lands as its result says, else as chance has it.
   * Undefined for an unknown NPC, once they have awarded three times, or before social
   * interaction starts.
   */
  socialQuestion(npcId: string): AskedSocialQuestion | undefined {
    if (!this.socialOpen) return undefined;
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

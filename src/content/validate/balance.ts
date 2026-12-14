import { CONTENT_VALIDATION } from "../../core";
import type { ContentPack, Objective, Quest } from "../schema";
import { parseClock } from "../time";
import { COLLECTIONS, type ValidationContext } from "./context";

/** Balance report (warning 5). Same numbers as the reference validator. */
export interface BalanceReport {
  readonly counts: Readonly<Record<string, number>>;
  readonly questEP: number;
  readonly questPP: number;
  readonly objectives: number;
  readonly estimatedContentGameMinutes: number;
  readonly availableGameMinutesAfterOverhead: number;
  readonly contentToTimeRatio: number;
}

/** Computes the balance report and warns when the content/time ratio is outside 1.2–2.5. */
export function balanceReport(ctx: ValidationContext): BalanceReport {
  const pack = ctx.pack;
  const estimated = pack.quests.reduce((sum, q) => sum + q.objectives.reduce((s, o) => s + objectiveMinutes(pack, o), 0), 0);
  const cfg = CONTENT_VALIDATION;
  const available = cfg.days * cfg.gameMinutesPerDay - cfg.overheadMinutes;
  const report: BalanceReport = {
    counts: Object.fromEntries(COLLECTIONS.map(([c]) => [c, pack[c].length])),
    questEP: sumReward(pack.quests, "ep"),
    questPP: sumReward(pack.quests, "pp"),
    objectives: pack.quests.reduce((s, q) => s + q.objectives.length, 0),
    estimatedContentGameMinutes: estimated,
    availableGameMinutesAfterOverhead: available,
    contentToTimeRatio: Number((estimated / available).toFixed(2)),
  };
  if (report.contentToTimeRatio < cfg.minContentRatio) {
    ctx.warn("balance", `content/time ratio ${report.contentToTimeRatio} < 1.2 (too little content for meaningful choices)`);
  }
  if (report.contentToTimeRatio > cfg.maxContentRatio) {
    ctx.warn("balance", `content/time ratio ${report.contentToTimeRatio} > 2.5`);
  }
  return report;
}

/** Fixed reward, else the larger choice option (reference behavior). */
function sumReward(quests: readonly Quest[], currency: "ep" | "pp"): number {
  return quests.reduce((sum, q) => {
    const fixed = q.reward[currency];
    if (fixed !== undefined) return sum + fixed;
    const options = q.reward.choice ?? [];
    const best = Math.max(...options.map((c) => c[currency] ?? 0), 0);
    return sum + best;
  }, 0);
}

/** Rough game minutes one objective takes, including travel. */
function objectiveMinutes(pack: ContentPack, o: Objective): number {
  const cfg = CONTENT_VALIDATION;
  switch (o.type) {
    case "challenge":
      return cfg.travelMinutes + challengeMinutes(pack, o.challenge);
    case "training":
      return cfg.travelMinutes + trainingMinutes(pack, o.training);
    case "wait":
      return cfg.travelMinutes + waitMinutes(o.from, o.until);
    case "deliver":
      return 2 * cfg.travelMinutes;
    case "talkTo":
    case "useComputer":
      return cfg.travelMinutes + cfg.talkMinutes + (hasOpenNode(pack, o.dialogue) ? cfg.openAnswerMinutes : 0);
    case "goTo":
      return cfg.travelMinutes;
  }
}

function challengeMinutes(pack: ContentPack, id: string): number {
  const format = pack.challenges.find((c) => c.id === id)?.format;
  return format ? CONTENT_VALIDATION.challengeMinutes[format] : CONTENT_VALIDATION.defaultChallengeMinutes;
}

function trainingMinutes(pack: ContentPack, id: string): number {
  const t = pack.trainings.find((x) => x.id === id);
  return (t?.durationMinutes ?? CONTENT_VALIDATION.defaultTrainingMinutes) + CONTENT_VALIDATION.trainingExtraMinutes;
}

function waitMinutes(from: string | undefined, until: string): number {
  if (from === undefined) return CONTENT_VALIDATION.defaultWaitMinutes;
  return (parseClock(until) ?? 0) - (parseClock(from) ?? 0);
}

function hasOpenNode(pack: ContentPack, dialogueId: string): boolean {
  const d = pack.dialogues.find((x) => x.id === dialogueId);
  return Object.values(d?.nodes ?? {}).some((n) => n.type === "open");
}

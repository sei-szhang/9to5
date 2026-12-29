import { SOCIAL_AXES, type WorkWeekRun } from "../workweek";

/** A first of the run that in-game help explains (SCR-2480), in the order they are shown. */
export type HelpTopic =
  | "task"
  | "collectible"
  | "ep"
  | "pp"
  | "reputation-up"
  | "reputation-down"
  | "social-up"
  | "social-down"
  | "objective";

/** What a topic is the first of: a gain and a loss are one. */
const FIRST_OF: Readonly<Record<HelpTopic, string>> = {
  task: "task",
  collectible: "collectible",
  ep: "ep",
  pp: "pp",
  "reputation-up": "reputation",
  "reputation-down": "reputation",
  "social-up": "social",
  "social-down": "social",
  objective: "objective",
};

const moved = (change: number, topic: "reputation" | "social"): HelpTopic[] =>
  change === 0 ? [] : [`${topic}-${change > 0 ? "up" : "down"}`];

/** The net social capital of the run's first award that moved any. */
function firstSocial(run: WorkWeekRun): number {
  const award = run.socialAwards.find((a) => SOCIAL_AXES.some((x) => a.scores[x] !== 0));
  if (!award) return 0;
  const net = SOCIAL_AXES.reduce((sum, x) => sum + award.scores[x], 0);
  return net === 0 ? 1 : net;
}

/**
 * Watches a run for each first. {@link check} returns the topics that happened since the last
 * call, each at most once: call it after every change. A primary objective counts when it turns
 * met during a day, not when the day starts with it met.
 */
export function watchHelp(run: WorkWeekRun): { readonly check: () => readonly HelpTopic[] } {
  const told = new Set<string>();
  const reputation = run.reputation;
  // The objectives already met when each day was first seen.
  const metAtStart = new Map<number, ReadonlySet<number>>();
  const objectiveMet = (): boolean => {
    const day = Math.floor(run.now / 1440);
    const goals = run.dayReport(day)?.goals ?? [];
    const before = metAtStart.get(day);
    if (before) return goals.some((g, i) => g.met && !before.has(i));
    metAtStart.set(day, new Set(goals.flatMap((g, i) => (g.met ? [i] : []))));
    return false;
  };
  const happened = (): HelpTopic[] => {
    const out: HelpTopic[] = [];
    if (run.attempts.size > 0) out.push("task");
    if (run.collections().some((s) => s.slots.some((slot) => slot.here))) out.push("collectible");
    if (run.earnings.some((e) => e.ep > 0)) out.push("ep");
    if (run.earnings.some((e) => e.pp > 0)) out.push("pp");
    out.push(...moved(run.reputation - reputation, "reputation"));
    out.push(...moved(firstSocial(run), "social"));
    if (objectiveMet()) out.push("objective");
    return out;
  };
  return {
    check: () =>
      happened().filter((topic) => {
        const first = FIRST_OF[topic];
        if (told.has(first)) return false;
        told.add(first);
        return true;
      }),
  };
}

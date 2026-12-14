import type { Objective, Quest } from "../schema";
import { isWorkday, isWorkdayTime } from "../time";
import type { ValidationContext } from "./context";
import { checkCondition, checkEffects, checkReward } from "./vocabulary";

/** Chains list their quests; rule 6 (deadlines, acyclic `next`, `closes`) and references. */
export function checkQuests(ctx: ValidationContext): void {
  for (const c of ctx.pack.chains) for (const q of c.quests) ctx.ref(q, "quest", `chain ${c.id}`);
  for (const q of ctx.pack.quests) checkQuest(ctx, q);
  checkNextGraph(ctx);
  checkCloses(ctx);
}

/** IDs of the quests that `q.next` can start. */
export function nextQuests(q: Quest): string[] {
  if (q.next === undefined) return [];
  return typeof q.next === "string" ? [q.next] : q.next.map((n) => n.quest);
}

function checkQuest(ctx: ValidationContext, q: Quest): void {
  const w = `quest ${q.id}`;
  ctx.ref(q.chain, "chain", w);
  if (q.giver !== "email") ctx.ref(q.giver, "npc", w);
  const chain = ctx.pack.chains.find((c) => c.id === q.chain);
  if (!chain?.quests.includes(q.id)) ctx.error(w, "quest not listed in its chain");
  q.objectives.forEach((o, i) => {
    checkObjective(ctx, o, `${w}.objectives[${i}]`);
  });
  if (q.deadline) {
    const d = q.deadline.day;
    if (!(d === "same" || d === "next" || isWorkday(d))) ctx.error(w, "bad deadline day");
    if (!isWorkdayTime(q.deadline.time)) ctx.error(w, "bad deadline time");
  }
  checkReward(ctx, q.reward, w);
  checkEffects(ctx, q.onComplete, `${w}.onComplete`);
  checkEffects(ctx, q.onFail, `${w}.onFail`);
  if (Array.isArray(q.next)) {
    for (const n of q.next) checkCondition(ctx, n.when, `${w}.next`);
  }
  for (const n of nextQuests(q)) {
    ctx.ref(n, "quest", w);
    ctx.granted.quest.add(n);
  }
  for (const c of q.closes ?? []) ctx.ref(c, "quest", w);
  if (q.sourceRefs) ctx.sources(q.sourceRefs, w);
}

function checkObjective(ctx: ValidationContext, o: Objective, ow: string): void {
  switch (o.type) {
    case "talkTo":
      ctx.ref(o.npc, "npc", ow);
      ctx.ref(o.dialogue, "dialogue", ow);
      break;
    case "useComputer":
      ctx.ref(o.dialogue, "dialogue", ow);
      break;
    case "challenge":
      ctx.ref(o.challenge, "challenge", ow);
      break;
    case "training":
      ctx.ref(o.training, "training", ow);
      break;
    case "deliver":
      if ("npc" in o.to) ctx.ref(o.to.npc, "npc", ow);
      break;
    case "wait":
      if (!isWorkdayTime(o.until) || (o.from !== undefined && !isWorkdayTime(o.from))) ctx.error(ow, "bad wait time");
      break;
    case "goTo":
      break;
  }
}

/** The `next` graph must be acyclic. */
function checkNextGraph(ctx: ValidationContext): void {
  const quests = new Map(ctx.pack.quests.map((q) => [q.id, q]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string, path: string[]): void => {
    if (state.get(id) === 1) {
      ctx.error(`quest ${id}`, `cycle in next graph: ${[...path, id].join(" → ")}`);
      return;
    }
    if (state.get(id) === 2) return;
    state.set(id, 1);
    const q = quests.get(id);
    for (const n of q ? nextQuests(q) : []) visit(n, [...path, id]);
    state.set(id, 2);
  };
  for (const id of quests.keys()) visit(id, []);
}

/** `closes` targets must not be ancestors of the quest in the `next` graph (rule 6). */
function checkCloses(ctx: ValidationContext): void {
  const parents = new Map<string, string[]>();
  for (const q of ctx.pack.quests) {
    for (const n of nextQuests(q)) parents.set(n, [...(parents.get(n) ?? []), q.id]);
  }
  for (const q of ctx.pack.quests) {
    const ancestors = collectAncestors(q.id, parents);
    for (const c of q.closes ?? []) {
      if (ancestors.has(c)) ctx.error(`quest ${q.id}`, `closes its ancestor '${c}'`);
    }
  }
}

function collectAncestors(id: string, parents: Map<string, string[]>): Set<string> {
  const out = new Set<string>();
  const stack = [...(parents.get(id) ?? [])];
  while (stack.length > 0) {
    const p = stack.pop();
    if (p === undefined || out.has(p)) continue;
    out.add(p);
    stack.push(...(parents.get(p) ?? []));
  }
  return out;
}

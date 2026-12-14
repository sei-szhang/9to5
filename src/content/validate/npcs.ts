import type { Npc } from "../schema";
import { isWorkdayTime } from "../time";
import type { ValidationContext } from "./context";
import { checkCondition } from "./vocabulary";

/** NPC references, archetype blocks and schedule times. */
export function checkNpcs(ctx: ValidationContext): void {
  for (const n of ctx.pack.npcs) {
    const w = `npc ${n.id}`;
    ctx.ref(n.dialogue.default, "dialogue", w);
    (n.dialogue.variants ?? []).forEach((v, i) => {
      checkCondition(ctx, v.when, `${w}.variants[${i}]`);
      ctx.ref(v.dialogue, "dialogue", w);
    });
    checkArchetypes(ctx, n, w);
    for (const s of n.schedule ?? []) {
      if (!isWorkdayTime(s.from) || !isWorkdayTime(s.to)) ctx.error(w, "bad schedule time");
    }
  }
}

/** Each archetype needs its block, and the block's references must resolve. */
function checkArchetypes(ctx: ValidationContext, n: Npc, w: string): void {
  if (n.archetypes.includes("delayer")) {
    if (!n.delayer) ctx.error(w, "delayer archetype needs delayer block");
    else ctx.ref(n.delayer.dialogue, "dialogue", w);
  }
  if (n.archetypes.includes("vendor") && !n.shop) ctx.error(w, "vendor archetype needs shop");
  for (const x of n.shop?.items ?? []) ctx.ref(x.item, "item", w);
  for (const x of n.shop?.skills ?? []) ctx.ref(x.skill, "skill", w);
  if (n.archetypes.includes("trainer")) for (const t of n.trainer?.trainings ?? []) ctx.ref(t, "training", w);
}

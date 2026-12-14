import type { ValidationContext } from "./context";
import { checkEffects } from "./vocabulary";

/** Rule 7: symmetric `excludes`, acyclic `requires`, positive cost; item effects resolve. */
export function checkSkillsAndItems(ctx: ValidationContext): void {
  const skills = new Map(ctx.pack.skills.map((s) => [s.id, s]));
  for (const s of ctx.pack.skills) {
    const w = `skill ${s.id}`;
    if (!(s.costEP > 0)) ctx.error(w, "costEP must be > 0");
    for (const x of s.excludes ?? []) {
      ctx.ref(x, "skill", w);
      if (!(skills.get(x)?.excludes ?? []).includes(s.id)) ctx.error(w, `excludes '${x}' is not symmetric`);
    }
    for (const x of s.requires ?? []) ctx.ref(x, "skill", w);
  }
  checkRequiresCycles(ctx, skills);
  for (const it of ctx.pack.items) checkEffects(ctx, it.effects, `item ${it.id}.effects`);
}

function checkRequiresCycles(ctx: ValidationContext, skills: Map<string, { requires?: string[] | undefined }>): void {
  const state = new Map<string, 1 | 2>();
  const visit = (id: string, path: string[]): void => {
    if (state.get(id) === 1) {
      ctx.error(`skill ${id}`, `cycle in requires: ${[...path, id].join(" → ")}`);
      return;
    }
    if (state.get(id) === 2) return;
    state.set(id, 1);
    for (const r of skills.get(id)?.requires ?? []) visit(r, [...path, id]);
    state.set(id, 2);
  };
  for (const id of skills.keys()) visit(id, []);
}

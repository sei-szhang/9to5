import { CONTENT_VALIDATION } from "../../core";
import type { Email } from "../schema";
import { isWorkday, isWorkdayTime } from "../time";
import type { ValidationContext } from "./context";
import { checkCondition, checkEffects } from "./vocabulary";

/** Email senders, triggers, actions and length limits. */
export function checkEmails(ctx: ValidationContext): void {
  for (const m of ctx.pack.emails) {
    const w = `email ${m.id}`;
    if (m.from.startsWith("npc-") && !ctx.has("npc", m.from)) ctx.error(w, `unknown npc '${m.from}'`);
    if (m.subject.length > CONTENT_VALIDATION.maxSubjectChars) ctx.warn(w, "subject > 80 chars");
    if (m.body.length > CONTENT_VALIDATION.maxBodyChars) ctx.warn(w, "body > 1200 chars");
    checkTrigger(ctx, m, w);
    checkEffects(ctx, m.onArrive, `${w}.onArrive`);
    (m.actions ?? []).forEach((a, i) => {
      checkEffects(ctx, a.effects, `${w}.actions[${i}]`);
      if (a.dialogue !== undefined) ctx.ref(a.dialogue, "dialogue", w);
    });
    if (m.sourceRefs) ctx.sources(m.sourceRefs, w);
  }
}

function checkTrigger(ctx: ValidationContext, m: Email, w: string): void {
  const t = m.trigger;
  if ((t.type === "briefing" || t.type === "scheduled") && !isWorkday(t.day)) ctx.error(w, "bad trigger day");
  if (t.type === "scheduled" && !isWorkdayTime(t.time)) ctx.error(w, "bad trigger time");
  if (t.type === "random") {
    if (!(t.weight > 0)) ctx.warn(w, "random email weight must be > 0");
    if (t.when) checkCondition(ctx, t.when, w);
  }
}

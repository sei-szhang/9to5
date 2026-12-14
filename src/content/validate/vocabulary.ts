import type { Condition, Effect, Reward } from "../schema";
import { isWorkdayTime } from "../time";
import type { ValidationContext } from "./context";

/** Checks references inside a condition tree (rule 2). */
export function checkCondition(ctx: ValidationContext, c: Condition, where: string): void {
  if ("all" in c) {
    c.all.forEach((x, i) => {
      checkCondition(ctx, x, `${where}.all[${i}]`);
    });
  } else if ("any" in c) {
    c.any.forEach((x, i) => {
      checkCondition(ctx, x, `${where}.any[${i}]`);
    });
  } else if ("not" in c) {
    checkCondition(ctx, c.not, `${where}.not`);
  } else if ("quest" in c) {
    ctx.ref(c.quest, "quest", where);
  } else if ("skill" in c) {
    ctx.ref(c.skill, "skill", where);
  } else if ("item" in c) {
    ctx.ref(c.item, "item", where);
  } else if ("talkingPoint" in c) {
    ctx.ref(c.talkingPoint, "talkingPoint", where);
  } else if ("training" in c) {
    ctx.ref(c.training, "training", where);
  } else if ("timeAfter" in c || "timeBefore" in c) {
    const time = "timeAfter" in c ? c.timeAfter : c.timeBefore;
    if (!isWorkdayTime(time)) ctx.error(where, "bad time");
  }
}

/** Checks references in effects and records what they grant (rule 2). */
export function checkEffects(ctx: ValidationContext, effects: readonly Effect[] | undefined, where: string): void {
  (effects ?? []).forEach((e, i) => {
    const w = `${where}[${i}]`;
    if ("startQuest" in e) {
      ctx.ref(e.startQuest, "quest", w);
      ctx.granted.quest.add(e.startQuest);
    } else if ("failQuest" in e) {
      ctx.ref(e.failQuest, "quest", w);
    } else if ("closeQuest" in e) {
      ctx.ref(e.closeQuest, "quest", w);
    } else if ("grantTalkingPoint" in e) {
      ctx.ref(e.grantTalkingPoint, "talkingPoint", w);
      ctx.granted.talkingPoint.add(e.grantTalkingPoint);
    } else if ("giveItem" in e) {
      ctx.ref(e.giveItem, "item", w);
    } else if ("takeItem" in e) {
      ctx.ref(e.takeItem, "item", w);
    } else if ("sendEmail" in e) {
      ctx.ref(e.sendEmail, "email", w);
      ctx.granted.email.add(e.sendEmail);
    }
  });
}

/** A reward choice must offer exactly two options. */
export function checkReward(ctx: ValidationContext, reward: Reward, where: string): void {
  if (reward.choice && reward.choice.length !== 2) ctx.error(where, "reward.choice must have 2 options");
}

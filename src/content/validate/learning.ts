import { CONTENT_VALIDATION } from "../../core";
import { isWorkday, isWorkdayTime } from "../time";
import type { ValidationContext } from "./context";
import { checkEffects, checkReward } from "./vocabulary";

/** Rule 8 (rubrics) and warning 6 (calibration). */
export function checkRubrics(ctx: ValidationContext): void {
  for (const r of ctx.pack.rubrics) {
    const w = `rubric ${r.id}`;
    ctx.sources(r.sourceRefs, w);
    if (r.criteria.length < CONTENT_VALIDATION.minRubricCriteria) ctx.error(w, "needs ≥ 2 criteria");
    const sum = r.criteria.reduce((s, c) => s + c.weight, 0);
    if (Math.abs(sum - 1) > CONTENT_VALIDATION.rubricWeightTolerance) ctx.error(w, `weights sum to ${sum}`);
    if (!r.calibration?.length) ctx.warn(w, "no calibration examples");
  }
}

/** Rule 5: trainings have 3–5 valid quiz questions and a workday deadline. */
export function checkTrainings(ctx: ValidationContext): void {
  for (const t of ctx.pack.trainings) {
    const w = `training ${t.id}`;
    ctx.sources(t.sourceRefs, w);
    ctx.ref(t.trainer, "npc", w);
    if (t.quiz.length < CONTENT_VALIDATION.minQuizQuestions || t.quiz.length > CONTENT_VALIDATION.maxQuizQuestions) {
      ctx.error(w, "quiz needs 3–5 questions");
    }
    t.quiz.forEach((q, i) => {
      if (!(q.correct >= 0 && q.correct < q.options.length)) ctx.error(w, `quiz[${i}] bad correct index`);
    });
    if (!isWorkday(t.deadline.day) || !isWorkdayTime(t.deadline.time)) ctx.error(w, "bad deadline");
    checkReward(ctx, t.reward, w);
    checkEffects(ctx, t.onPass, `${w}.onPass`);
  }
}

/** Talking points: strength 1–3, ≥ 1 valid question, resolvable askers and rubrics. */
export function checkTalkingPoints(ctx: ValidationContext): void {
  for (const tp of ctx.pack.talkingPoints) {
    const w = `talkingPoint ${tp.id}`;
    ctx.sources(tp.sourceRefs, w);
    if (![1, 2, 3].includes(tp.strength)) ctx.error(w, "strength must be 1–3");
    if (tp.questions.length === 0) ctx.error(w, "needs ≥ 1 question");
    tp.questions.forEach((q, i) => {
      if (q.type === "choice" && !(q.correct >= 0 && q.correct < q.options.length)) {
        ctx.error(w, `question ${i} bad correct index`);
      }
      if (q.type === "open") ctx.ref(q.rubric, "rubric", w);
      if (q.asker !== undefined) ctx.ref(q.asker, "npc", w);
    });
  }
}

/** Presentation panels and times, and warning 1 (agenda coverage). */
export function checkPresentations(ctx: ValidationContext): void {
  for (const key of ["statusReview", "final"] as const) {
    const p = ctx.pack.presentations[key];
    const w = `presentations.${key}`;
    for (const n of p.panel) ctx.ref(n, "npc", w);
    if (!isWorkdayTime(p.time)) ctx.error(w, "bad time");
    for (const topic of p.agendaTopics) {
      const n = ctx.pack.talkingPoints.filter((t) => t.topics.includes(topic)).length;
      if (n === 0) ctx.warn(w, `agenda topic '${topic}' not covered by any talking point`);
      else if (n < 2) ctx.warn(w, `agenda topic '${topic}' covered by only ${n} talking point`);
    }
  }
}

/** Rule 9: grades descend by minPP and end at 0. */
export function checkGrades(ctx: ValidationContext): void {
  const grades = ctx.pack.grades;
  for (let i = 1; i < grades.length; i += 1) {
    if (!((grades[i]?.minPP ?? 0) < (grades[i - 1]?.minPP ?? 0))) ctx.error("grades", "minPP must descend");
  }
  if (grades.at(-1)?.minPP !== 0) ctx.error("grades", "last grade must have minPP 0");
}

/** Warning 2 (talking points nobody grants) and quests nothing starts. Run after all effects were seen. */
export function checkGrants(ctx: ValidationContext): void {
  for (const tp of ctx.pack.talkingPoints) {
    if (!ctx.granted.talkingPoint.has(tp.id)) ctx.warn(`talkingPoint ${tp.id}`, "not granted by any effect");
  }
  for (const q of ctx.pack.quests) {
    if (!ctx.granted.quest.has(q.id)) ctx.warn(`quest ${q.id}`, "never started by any effect or next");
  }
}

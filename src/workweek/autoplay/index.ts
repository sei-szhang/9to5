/**
 * Auto play and hints (docs/spec/autoplay.md): one planner that reads a run and says what to do next.
 * Auto play does the step; a hint only says it. It needs nothing from the world's author and
 * never looks at the outcome of a roll that has not happened yet. Pure: no DOM, no movement.
 */

export { stepKey } from "./types";
export type { PlanStep, PlanContext, WeekPlan } from "./types";
export { bestChoice } from "./worth";
export { nextStep } from "./next";
export { performStep } from "./perform";
export { stepTaskIds, stepText } from "./text";

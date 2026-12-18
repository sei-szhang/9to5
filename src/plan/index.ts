/** Structured floor-plan input: schema, validator, compiler into `BuildingSpec` (SCR-028). */
export * from "./schema";
export { compileFloorPlan, FLOORPLAN_PROFILE_ID, PX_PER_M, type CompileOptions } from "./compile";
export { validateFloorPlan, validateFloorPlanText, type PlanCheck } from "./validate";
export {
  formatProblem,
  formatProblemList,
  type PlanProblem,
  type ProblemSeverity,
} from "./problems";
export { serializeFloorPlan } from "./serialize";
export { isSecureConnection, nameHasNumber, overlapArea, roomNumbers } from "./validate-contract";
export { AUTHORING_PROMPT } from "./authoring";

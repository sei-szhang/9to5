/** Structured floor-plan input: schema, validator, compiler into `BuildingSpec` (SCR-028). */
export * from "./schema";
export { compileBlueprint, BLUEPRINT_PROFILE_ID, PX_PER_M, type CompileOptions } from "./compile";
export { validateBlueprint, validateBlueprintText, type PlanCheck } from "./validate";
export {
  formatProblem,
  formatProblemList,
  type PlanProblem,
  type ProblemSeverity,
} from "./problems";
export { serializeBlueprint } from "./serialize";
export { isSecureConnection, nameHasNumber, overlapArea, roomNumbers } from "./validate-contract";
export { AUTHORING_PROMPT } from "./authoring";

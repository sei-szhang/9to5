/** Structured floor-plan input: schema, validator, compiler into `BuildingSpec` (SCR-028). */
export * from "./schema";
export { compileBlueprint, BLUEPRINT_PROFILE_ID, PX_PER_M } from "./compile";
export { validateBlueprint, validateBlueprintText, type PlanCheck } from "./validate";
export { formatProblem, formatProblemList, type PlanProblem } from "./problems";
export { serializeBlueprint } from "./serialize";
export { nameHasNumber, roomNumbers } from "./validate-contract";

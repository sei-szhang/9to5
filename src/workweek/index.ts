/** Public API of `workweek`: Work Week content loading, validation and run rules (SCR-033). */
export * from "./types";
export { bundledSchemas, checkDocument, latestVersion } from "./schemas";
export { loadWorldFiles } from "./load";
export { maxPp, scenarioMaxPp } from "./max-pp";
export * from "./package";
export * from "./thoughts";
export * from "./perks";
export * from "./starting-point";
export * from "./access";
export { checkAccess, type RoomRef } from "./access-check";
export { collectiblesOf, collectibleSpot } from "./collectibles";
export * from "./autoplay";
export { upgradeBlueprintText, upgradeWorldFiles, type Upgrade } from "./upgrade";
export { planWeek, reachability } from "./rehearse";
export { checkWorld } from "./check";
export { indexPlan } from "./check/shared";
export { requireCycles } from "./check/tasks";
export { triviaPool } from "./check/dialogue";

export {
  startSpawn,
  floorPictures,
  entranceSpot,
  roomCenter,
  type RoomEntrance,
  type PlacedFurnishing,
} from "./office";
export {
  checkReferences,
  formatWorldProblem,
  isError,
  loadPackage,
  type World,
  type WorldLoad,
} from "./world";
export * from "./greeting";
export * from "./social";
export { upgradeAxisNames } from "./axis-names";
export * from "./object-tasks";
export * from "./sudoku";
export * from "./minigames";
export * from "./time";
export { type Ending, type Farewell } from "./endings";
export { glbProblem, MAX_GLB_BYTES, glbVariants } from "./glb";
export { BASE_MODELS } from "./base-models";
export * from "./images";
export * from "./audio";
export { basePp } from "./run/tasks";
export { WorkWeekRun } from "./run";
export { DISCOVERY_EP } from "./run/exploration";
export { MET_EP } from "./run/people";
export {
  type CollectibleSlot,
  type Discovered,
  type ObjectOffer,
  type BadgeKind,
  type EpicTask,
  type EpicView,
  type RunSnapshot,
  type NpcRequirement,
  type NpcView,
  type CalendarEntry,
  type InboxMessage,
  type MeetingView,
  type Offer,
  type TalkDone,
  type InventoryEntry,
  type ReputationGate,
  type MeetingDone,
  type PromptRoll,
  type TaskAttempt,
  type CheatCode,
} from "./run/types";
export { isPractice } from "./run/help";
export * from "./tasklist";
export * from "./meetings";
export * from "./help";
export * from "./questions";
export { Walkers, WALK_CONFIG, type NpcPose } from "./walking";
export * from "./objectives";
export { DIFFICULTIES, type StartValues } from "./objective-schema";
export * from "./marks";
export * from "./personality";

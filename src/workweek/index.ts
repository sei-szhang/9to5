/** Public API of `workweek`: Work Week content loading, validation and run rules (SCR-033). */
export * from "./types";
export { bundledSchemas, checkDocument, latestVersion, schemaFor } from "./schemas";
export { loadScenarioFiles, type FileReader, type LoadedFiles } from "./load";
export * from "./package";
export * from "./thoughts";
export * from "./perks";
export * from "./access";
export { checkAccess, explorableRooms, type RoomRef } from "./access-check";
export { collectiblesOf, collectibleSpot, completeSets } from "./collectibles";
export * from "./autoplay";
export { planWeek, reachability } from "./rehearse";
export { checkScenario, indexPlan, puzzlePool, requireCycles, triviaPool } from "./check";
export { resolveLayout, resolvePlacement, rotateLocal, type Furnishing } from "./furnish";
export {
  buildScenarioWorld,
  startSpawn,
  floorPictures,
  entranceSpot,
  roomCenter,
  COWORKER_REACH_M,
  type RoomEntrance,
  type PlacedCoworker,
  type PlacedFurnishing,
  type ScenarioWorld,
} from "./world";
export {
  checkReferences,
  formatScenarioProblem,
  isError,
  loadPackage,
  loadScenario,
  type LoadOptions,
  resolveFinishes,
  type Finishes,
  type Scenario,
  type ScenarioLoad,
} from "./scenario";
export * from "./greeting";
export * from "./social";
export { upgradeAxisNames } from "./axis-names";
export * from "./object-tasks";
export * from "./sudoku";
export * from "./minigames";
export * from "./time";
export { endingOf, type Ending } from "./endings";
export { glbJson, glbProblem, MAX_GLB_BYTES, glbVariants } from "./glb";
export * from "./images";
export * from "./audio";
export {
  basePp,
  hashString,
  WorkWeekRun,
  DISCOVERY_EP,
  type CollectibleFind,
  type CollectibleSlot,
  type Discovered,
  isPractice,
  type ObjectOffer,
  type BadgeKind,
  type GoHome,
  type EpicTask,
  type EpicView,
  type Earning,
  type RunSnapshot,
  type CoworkerView,
  type CalendarEntry,
  type InboxMessage,
  type MeetingState,
  type MeetingStatusChange,
  type MeetingFlow,
  type MeetingView,
  type PromptResult,
  type Offer,
  type TeleportCheck,
  type SudokuState,
  type TalkDone,
  type InventoryEntry,
  type ReputationGate,
  type MeetingDone,
  type TaskAttempt,
  type TriviaState,
} from "./run";
export * from "./tasklist";
export * from "./meetings";
export * from "./help";
export {
  departures,
  stopPoint,
  Walkers,
  WALK_CONFIG,
  type CoworkerPose,
  type Departure,
  type WalkObstacle,
} from "./walking";
export * from "./objectives";
export {
  DIFFICULTIES,
  type BonusGoal,
  type CarryOver,
  type Difficulty as VariantDifficulty,
  type Goal,
  type Limit,
  type ObjectiveDay,
  type StartValues,
} from "./objective-schema";
export * from "./marks";
export * from "./personality";

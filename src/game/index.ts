/** Play mode (doc 08): session wiring and the Play screen. */
export {
  LoadingScreen,
  PlayScreen,
  type PlayGraphics,
  type PlayProgress,
  type PlayScreenProps,
} from "./PlayScreen";
export { ComputerScreen, type ChatPort } from "./ComputerScreen";
export { placeStation, type ComputerStation } from "./computer";
export {
  GameSession,
  describeFlags,
  type DebugInfo,
  type HudState,
  type MapView,
  type ObjectMenu,
  type SessionOptions,
  type ViewCone,
} from "./session";
export {
  FIRST_PERSON_CONFIG,
  FirstPersonView,
  easeToward,
  inViewCone,
  type FirstPersonInput,
} from "./first-person";
export { objectAt, roomTitle, type ObjectAction, type ObjectInfo } from "./object-info";
export { applyKey, directionFor, firstPersonInput, noKeys, type HeldKeys } from "./input";
export {
  drawMapLabels,
  fitPlan,
  mapLabels,
  nextLeg,
  searchRooms,
  type MapLabel,
  type RoomHit,
  type RouteLeg,
} from "./floor-map";
export { pickStart, sessionScene, type SessionScene, type Spot } from "./workweek-scene";
export { decodeSave, encodeSave } from "./save-codec";
export type { RunSave } from "./Scorecard";
export { quitNeedsConfirm, weekdayName } from "./Scorecard";

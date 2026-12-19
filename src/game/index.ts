/** Play mode (doc 08): session wiring and the Play screen. */
export { LoadingScreen, PlayScreen, type PlayGraphics, type PlayScreenProps } from "./PlayScreen";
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
} from "./session";
export { objectAt, roomTitle, type ObjectAction, type ObjectInfo } from "./object-info";
export { applyKey, directionFor, noKeys, type HeldKeys } from "./input";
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

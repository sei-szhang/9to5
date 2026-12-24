/** Public API of `office`: derived models of a `BuildingSpec` (doc 07 §1, doc 02 §3). */
export { doorKnobs, glazedParts, otherName, PLAQUE_SIZE_M, roomLine } from "./geometry";
export { CONNECTOR_LABEL_RADIUS_M, labelSpot } from "./connector-spot";
export { WORLD_CONFIG, type WorldConfig } from "./config";
export { NavGrid } from "./nav-grid";
export type { DoorInfo } from "./doors";
export {
  buildFloorModel,
  isTraversable,
  withBuildingPois,
  type ConnectorZone,
  type FloorModel,
  type PoiInfo,
  type RoomInfo,
} from "./floor-model";
export {
  elevatorPanels,
  hingedLeaves,
  OPEN_TYPES,
  planMesh,
  rotationFacing,
  isStationPoi,
  stairKind,
  type StairKind,
  STATION_POI_SUFFIX,
  rotationForDirection,
  type BoxInstance,
  type BoxKind,
  type DynamicDoor,
  type PlanDoor,
  type FloorMaterial,
  type GeometryDescription,
  type PlanMesh,
  type PropKind,
  type Vec3,
  type WallPiece,
} from "./geometry";
export {
  placeWindows,
  WINDOW_DEFAULTS,
  type ManualWindow,
  type WindowConfig,
  type WindowPlacement,
  type WindowProblem,
  type WindowRoom,
  type WindowSide,
} from "./windows";
export { Navigator, pathLength, type NavPath } from "./navigator";
export { CollisionGeometry } from "./collision-geometry";
export { nearestPoi, pathDistance, poisWhere, roomAt, roomsWhere } from "./queries";
export { chooseSpawn, mainRegion, roomSpawn, type SpawnPoint } from "./spawn";
export { solidifyClosedRooms } from "./closed-rooms";
export { triangulate } from "./triangulate";
export { FloorModelCache } from "./cache";
export { corridorTypicalWidth, resolveWorldScale, toGameSpec, type WorldScale } from "./scale";
export {
  PICTURE_DEFAULTS,
  placePictures,
  type PicturePlacement,
  type PictureSpec,
  type PictureProblem,
} from "./pictures";

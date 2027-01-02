/** Public API of `office`: derived models of a `BuildingSpec` (doc 07 §1, doc 02 §3). */
export { doorKnobs, glazedParts, PLAQUE_SIZE_M, roomLine } from "./geometry";
export { CONNECTOR_LABEL_RADIUS_M, labelSpot } from "./connector-spot";
export { type WorldConfig } from "./config";

export type { DoorInfo } from "./doors";
export {
  buildFloorModel,
  withBuildingPois,
  type ConnectorZone,
  type FloorModel,
  type RoomInfo,
} from "./floor-model";
export {
  hingedLeaves,
  isStationPoi,
  stairKind,
  STATION_POI_SUFFIX,
  rotationForDirection,
  type BoxInstance,
  type DynamicDoor,
  type FloorMaterial,
  type GeometryDescription,
  type PlanDoor,
  type PlanMesh,
  type PropKind,
  type Vec3,
  type WallPiece,
} from "./geometry";
export {
  placeWindows,
  type ManualWindow,
  type WindowConfig,
  type WindowPlacement,
} from "./windows";
export { Navigator } from "./navigator";

export { pathDistance, inRoom, roomAt, beyondDoor } from "./queries";
export { chooseSpawn, mainRegion, roomSpawn, type SpawnPoint } from "./spawn";
export { solidifyClosedRooms } from "./closed-rooms";
export { triangulate } from "./triangulate";
export { FloorModelCache } from "./cache";
export { resolveWorldScale, toGameSpec } from "./scale";
export { placePictures, type PicturePlacement, type PictureSpec } from "./pictures";

/** The 3D description of a floor, built from its plan. */

export { PLAQUE_SIZE_M, roomLine } from "./types";
export type {
  FloorMaterial,
  PropKind,
  Vec3,
  BoxInstance,
  WallPiece,
  PlanMesh,
  DynamicDoor,
  GeometryDescription,
  PlanDoor,
} from "./types";
export { STATION_POI_SUFFIX, isStationPoi } from "./rooms";
export { rotationForDirection, planDoor, hingedLeaves, doorKnobs, glazedParts } from "./doors";
export { wallPieces } from "./walls";
export { stairKind } from "./stairs";
export { describeGeometry } from "./describe";

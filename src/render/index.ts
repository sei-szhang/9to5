/** Public API of `render`: Three.js scene from `office` geometry, camera, cutaway, minimap (doc 07). */
export {
  createRenderer,
  type FirstPersonCamera,
  type FrameInput,
  type QualityPreset,
  type RenderEntity,
  type RenderHandle,
  type RenderOptions,
  type RenderStats,
} from "./renderer";
export {
  CAMERA_CONFIG,
  cameraOffset,
  rayPlaneY,
  screenToPlanDirection,
  springStep,
  wrapAngle,
  yawAfterDrag,
} from "./camera-math";
export { CUTAWAY_CONFIG, animateCuts, cutTargets } from "./cutaway";
export {
  drawMinimapBase,
  drawMinimapPlayer,
  fromMinimap,
  minimapTransform,
  toMinimap,
  type MinimapTransform,
} from "./minimap";
export { PALETTE } from "./palette";
export {
  resolvePick,
  cutWallHeight,
  WALL_STEP_BACK_M,
  type PickResult,
  type SceneHit,
} from "./picking";
export {
  type ColleagueVisual,
  type FurnishingVisual,
  type SceneDecor,
  type SurfaceFinishes,
} from "./furnishings";
export type { ColleagueBadge } from "./badge";
export type { OverheadMark, Usable } from "./use-marks";
export { COMPUTER_CALL } from "./use-marks";
export type { PictureVisual } from "./pictures";
export type { CollectibleVisual } from "./collectibles";
export { Character } from "./character";
export { modelPortrait } from "./portrait";
export { offlineGltfLoader } from "./gltf";

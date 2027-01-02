/** Public API of `render`: Three.js scene from `office` geometry, camera, cutaway, minimap (doc 07). */
export { createRenderer } from "./renderer";
export { type FirstPersonCamera, type QualityPreset, type RenderHandle } from "./renderer/types";
export { CAMERA_CONFIG, screenToPlanDirection } from "./camera-math";

export {
  drawMinimapBase,
  drawMinimapPlayer,
  fromMinimap,
  minimapTransform,
  toMinimap,
  type MinimapTransform,
} from "./minimap";

export { type NpcVisual, type FurnishingVisual, type SceneDecor } from "./furnishings";
export type { NpcBadge } from "./badge";
export type { OverheadMark, Usable } from "./use-marks";
export { COMPUTER_CALL } from "./use-marks";
export type { PictureVisual } from "./pictures";
export type { CollectibleVisual } from "./collectibles";
export { Character } from "./character";
export { modelPortrait } from "./portrait";
export { offlineGltfLoader } from "./gltf";
// The flat figures' shapes, shared with the portraits (SCR-1891).
export { pixelPerson } from "./styles/pixel-figure";
export { paperSheets } from "./styles/paper-figure";
export { sampleRoom, type RoomColors } from "./sample-room";
export { PALETTE } from "./palette";

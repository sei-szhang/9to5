import { setStyleId, styleId } from "./styles/current";
import { fontsReady, loadStyleFonts } from "./styles/fonts";
import {
  backgroundColor,
  lightHour,
  lightScene,
  styleShadows,
  type BaseLight,
} from "./styles/scene";
import { daylightAt } from "./styles/daylight";
import { stylePass } from "./styles/pass";
import { styleEffects } from "./styles/effects";
import { seesFigure } from "./sight";
import {
  cutWallHeight,
  nearestWithin,
  resolvePick,
  type PickResult,
  type SceneHit,
} from "./picking";
import * as THREE from "three";
import type { FloorModel } from "../world";
import { rayPlaneY } from "./camera-math";
import { type EmoteId, type Mood, type StyleId, type Vec2 } from "../core";
import { CUTAWAY_CONFIG } from "./cutaway";
import { concealed, type SceneDecor } from "./furnishings";
import { Character, ownViewStyle } from "./character";
import { PALETTE } from "./palette";
import { type NpcBadge } from "./badge";
import { shapeChatCone, type ChatConeShape } from "./chat-cone";
import { drawSpeech } from "./speech";
import {
  type FirstPersonCamera,
  type QualityPreset,
  type RenderHandle,
  type RenderOptions,
} from "./renderer/types";
import { compileInTurn } from "./compile";
import { HANDHELD } from "./device";
import { RendererView } from "./renderer/view";

/** How far a door part reaches from its door's center (a leaf of a 2 m double door). */
const DOOR_PART_REACH_M = 2;

/** The longest the loading screen waits for shaders. */
const COMPILE_WAIT_MS = 5000;

/** How many shaders a phone or tablet compiles together (SCR-2382). */
const HANDHELD_SHADERS = 4;

/** Creates the Three.js renderer bound to a canvas (doc 07 §8). */
export function createRenderer(canvas: HTMLCanvasElement, options: RenderOptions): RenderHandle {
  // Before the renderer: its player figure is built with it.
  setStyleId(options.style ?? "lifelike");
  const renderer = new ThreeRenderer(canvas, options);
  renderer.awaitFonts();
  return renderer;
}

/**  */
class ThreeRenderer extends RendererView implements RenderHandle {
  /** First person shows an NPC's labels only while the eye can see them (SCR-630). */
  protected updateSight(): void {
    const walls = this.walls;
    if (!this.firstPerson || !walls) {
      this.furnish.setSight(undefined);
      return;
    }
    const scene = {
      walls,
      windows: this.placedWindows,
      boxes: this.floorGroup.children.filter((o) => o.userData.pick === "box"),
      elevation: this.elevation,
    };
    this.furnish.setSight((x, z) => seesFigure(scene, this.camera.position, x, z));
  }

  labelledNpcs(): string[] {
    return this.furnish.labelled();
  }

  pick(screenX: number, screenY: number): PickResult {
    const ndc = new THREE.Vector2(
      (screenX / this.size.width) * 2 - 1,
      -(screenY / this.size.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const o = ray.ray.origin;
    const d = ray.ray.direction;
    const at = rayPlaneY([o.x, o.y, o.z], [d.x, d.y, d.z], this.elevation);
    const floor = at && {
      at,
      distance: Math.hypot(at[0] - o.x, this.elevation - o.y, at[1] - o.z),
    };
    return resolvePick(this.sceneHits(ray), floor, [o.x, o.z]);
  }

  /** Wall, box and prop hits nearest first; walls count only below their cutaway height. */
  private sceneHits(ray: THREE.Raycaster): SceneHit[] {
    const targets: THREE.Object3D[] = [];
    for (const root of [this.floorGroup, this.furnish.group]) {
      root.traverseVisible((obj) => {
        if (obj.userData.pick) targets.push(obj);
      });
    }
    const hits: SceneHit[] = [];
    for (const h of ray.intersectObjects(targets, false)) {
      const at: Vec2 = [h.point.x, h.point.z];
      if (h.object.userData.pick === "wall") {
        const piece = h.instanceId === undefined ? undefined : this.walls?.pieceOf(h.instanceId);
        if (this.wallCovers(piece, h.point.y - this.elevation)) {
          hits.push({ kind: "wall", distance: h.distance, at });
        }
        continue;
      }
      const anchors = h.object.userData.anchors as readonly Vec2[] | undefined;
      const anchor =
        h.instanceId !== undefined && anchors
          ? anchors[h.instanceId]
          : (h.object.userData.anchor as Vec2 | undefined)
            ? (h.object.userData.anchor as Vec2)
            : h.object.userData.doorPart
              ? nearestWithin(at, this.doorPoints, DOOR_PART_REACH_M)
              : undefined;
      hits.push({ kind: "object", distance: h.distance, at, ...(anchor ? { anchor } : {}) });
    }
    return hits;
  }

  /** True when wall piece `i` (as currently cut) reaches height `y` above the floor. */
  private wallCovers(i: number | undefined, y: number): boolean {
    const piece = i === undefined ? undefined : this.walls?.pieces[i];
    if (i === undefined || !piece || !this.walls) return false;
    if (this.walls.faded(i)) return false;
    const ratio = this.walls.cut[i * 2 + 1] ?? 1;
    return y <= cutWallHeight(piece.height, this.cuts[i] ?? 0, ratio) + 1e-3;
  }

  // Declared without a value: the base constructor sets it, through setQuality.
  declare private baseLight: BaseLight | undefined;
  private playerLook: SceneDecor["playerLook"];
  private playerSpeech: string | undefined;
  private disposed = false;

  /**
   * Compiles the shaders while the loading screen is still up, so the first frames do not stall on
   * them (SCR-2322). A browser that never answers is not waited for.
   */
  async ready(): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let over = false;
    const late = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, COMPILE_WAIT_MS);
    });
    const { renderer, scene, camera } = this;
    const compiled = (
      HANDHELD
        ? compileInTurn(renderer, scene, camera, HANDHELD_SHADERS, () => over || this.disposed)
        : renderer.compileAsync(scene, camera)
    ).then(
      () => undefined,
      () => undefined,
    );
    await Promise.race([compiled, late]);
    over = true;
    clearTimeout(timer);
  }

  setQuality(q: QualityPreset): void {
    // Each preset has its own materials in some styles, so a change redraws the floor.
    const rematerial = this.quality !== q;
    this.quality = q;
    this.light();
    this.resize(this.size.width, this.size.height, window.devicePixelRatio || 1);
    if (rematerial) this.redraw();
  }

  setStyle(style: StyleId): void {
    if (style === styleId()) return;
    setStyleId(style);
    this.light();
    this.newPlayer();
    this.redraw();
    this.awaitFonts();
  }

  /** Canvas text drawn before the style's fonts are in is drawn again once they are. */
  awaitFonts(): void {
    if (fontsReady()) return;
    void loadStyleFonts().then(() => {
      if (!this.disposed && fontsReady()) this.redraw();
    });
  }

  /** Shadows, lights and the drawing pass of the style and quality in force. */
  private light(): void {
    const { renderer, scene, hemi, sun } = this;
    const shadows = this.quality === "high" && styleShadows();
    renderer.shadowMap.enabled = shadows;
    sun.castShadow = shadows;
    this.baseLight = lightScene({ renderer, scene, hemi, sun }, this.quality);
    this.applyDaylight();
    const id = styleId();
    this.ink?.dispose();
    // Comic on Low keeps cel shading without outlines; Pixel looks the same everywhere.
    this.ink = stylePass(renderer, id, this.quality === "low");
    this.newEffects();
  }

  /** The lights, sky and everything unlit as they are at this hour. */
  protected applyDaylight(): void {
    // Not before the first lights: the base class is still being built.
    if (!this.baseLight) return;
    const { renderer, scene, hemi, sun } = this;
    const hour = daylightAt(this.minute, styleId());
    const tint = lightHour({ renderer, scene, hemi, sun }, this.baseLight, hour);
    this.sunHeight = hour.height;
    const sky = new THREE.Color().setRGB(...hour.sky, THREE.SRGBColorSpace);
    if (this.firstPerson) renderer.setClearColor(sky);
    else renderer.setClearColor(new THREE.Color(backgroundColor()).multiply(tint));
    const ground = (this.outdoors.material as THREE.MeshBasicMaterial).color;
    ground.set(PALETTE.outdoorGround).multiply(tint);
    (this.ceiling?.material as THREE.MeshBasicMaterial | undefined)?.color.copy(tint);
    this.windows?.setSky(sky);
  }

  private newEffects(): void {
    if (this.effects) this.scene.remove(this.effects.root);
    this.effects?.dispose();
    this.effects = this.quality === "low" ? undefined : styleEffects(styleId());
    if (this.effects) this.scene.add(this.effects.root);
  }

  /** Builds the floor on screen again, with everything the game has told us about it. */
  private redraw(): void {
    const model = this.model;
    if (!model) return;
    const follow = { ...this.follow };
    this.furnish.restyle();
    this.loadFloor(model);
    this.follow = follow;
    if (this.frameStates) this.doorFrames?.set(this.frameStates);
    if (this.connectorStates) this.connectorLabels?.setStates(this.connectorStates);
    this.showWalls();
    this.setHiddenRooms(this.hiddenRooms);
    this.setSpeech("player", this.playerSpeech);
  }

  override setFirstPerson(view: FirstPersonCamera | undefined): void {
    const was = Boolean(this.firstPerson);
    super.setFirstPerson(view);
    const style = styleId();
    if (was !== Boolean(view) && ownViewStyle(style) !== style) this.newPlayer();
  }

  /** Swaps the player's figure for a new one of the current look and style. */
  private newPlayer(): void {
    const old = this.player;
    const first = this.firstPerson !== undefined;
    const style = first ? ownViewStyle(styleId()) : styleId();
    this.player = new Character(this.playerLook, PALETTE.accent, this.playerMood, style);
    this.player.setOwnView(first);
    this.player.root.position.copy(old.root.position);
    this.player.root.rotation.copy(old.root.rotation);
    this.scene.remove(old.root);
    old.dispose();
    this.scene.add(this.player.root);
    this.paintPlayer();
  }

  override dispose(): void {
    this.disposed = true;
    this.ink?.dispose();
    this.effects?.dispose();
    super.dispose();
    setStyleId("lifelike");
  }

  /** A new floor's sky, ceiling and windows take the hour's light at once. */
  override loadFloor(model: FloorModel): void {
    super.loadFloor(model);
    this.applyDaylight();
  }

  setLowWalls(on: boolean): void {
    this.lowWalls = on;
    this.showWalls();
  }

  /** First person always has full walls under its ceiling, also with Low walls on. */
  protected fullWalls(): boolean {
    return !this.lowWalls || Boolean(this.firstPerson);
  }

  protected showWalls(): void {
    this.walls?.setMode(this.fullWalls() ? "fade" : "cut");
    this.windows?.setCuts(this.cuts, this.fullWalls());
    this.pictures?.setCuts(this.cuts, this.fullWalls());
    this.doorFrames?.setHeight(this.fullWalls() ? undefined : CUTAWAY_CONFIG.cutHeightM);
    const lintels = this.floorGroup.getObjectByName("boxes:lintel");
    if (lintels) lintels.visible = this.fullWalls();
  }

  setPlayerMood(mood: Mood): void {
    this.playerMood = mood;
    this.player.setMood(mood);
  }

  setPlayerColor(color: string): void {
    if (color === this.playerColor) return;
    this.playerColor = color;
    this.paintPlayer();
  }

  private paintPlayer(): void {
    this.player.setAccent(this.playerColor);
    (this.marker.material as THREE.MeshBasicMaterial).color.set(this.playerColor);
    this.pathDots.setColor(this.playerColor);
  }

  setDecor(decor: SceneDecor): void {
    // Finishes apply to floors loaded from now on; GLB furnishings appear once parsed.
    void this.furnish.setDecor(decor);
    if (decor.playerLook) {
      // The player's look comes with the scenario: swap the figure for one that matches.
      this.playerLook = decor.playerLook;
      this.newPlayer();
    }
  }

  setNpcBadges(badges: ReadonlyMap<string, NpcBadge | undefined>): void {
    this.furnish.setBadges(badges);
  }

  emote(who: string, emote: EmoteId): void {
    if (who === "player") this.player.emote(emote);
    else this.furnish.emote(who, emote);
  }

  setChatCone(cone: ChatConeShape | undefined): void {
    this.coneShape = cone;
    if (!cone && this.coneMesh) this.coneMesh.visible = false;
  }

  /** Lays the translucent triangle on the floor in front of the player and pulses it. */
  protected updateChatCone(dt: number): void {
    const c = this.coneShape;
    if (!c) return;
    if (!this.coneMesh) {
      this.coneMesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({
          color: "#ffd24a",
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      this.coneMesh.renderOrder = 5;
      this.scene.add(this.coneMesh);
    }
    shapeChatCone(this.coneMesh.geometry, c, this.elevation);
    this.coneMesh.visible = true;
    this.coneClock += dt;
    (this.coneMesh.material as THREE.MeshBasicMaterial).opacity =
      0.28 + 0.2 * Math.sin(this.coneClock * 7);
  }

  setSpeech(who: string, text: string | undefined): void {
    if (who !== "player") {
      this.furnish.setSpeech(who, text);
      return;
    }
    this.playerSpeech = text;
    if (this.playerBubble) {
      this.scene.remove(this.playerBubble);
      this.playerBubble.material.map?.dispose();
      this.playerBubble.material.dispose();
      this.playerBubble = undefined;
    }
    if (text === undefined) return;
    const canvas = drawSpeech(text, PALETTE.accent);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }),
    );
    sprite.renderOrder = 6;
    sprite.scale.set(canvas.width / 110, canvas.height / 110, 1);
    sprite.userData.height = canvas.height / 110;
    sprite.position.set(
      this.playerXZ[0],
      this.elevation + 2.0 + canvas.height / 220,
      this.playerXZ[1],
    );
    sprite.visible = !this.firstPerson;
    this.playerBubble = sprite;
    this.scene.add(sprite);
  }

  setHiddenRooms(hidden: ReadonlySet<string>): void {
    this.hiddenRooms = hidden;
    this.showCeilingRooms();
    this.furnish.setHidden(hidden, this.views);
    this.useMarks?.setHidden(hidden);
    this.collectibleSprites?.setHidden(hidden);
    this.pictures?.setHidden(hidden);
    for (const [id, overlay] of this.roomOverlays) overlay.visible = hidden.has(id);
    const m = new THREE.Matrix4();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const { mesh, rooms } of this.propRooms) {
      const base = mesh.userData.matrices as THREE.Matrix4[];
      rooms.forEach((room, i) => {
        const at = (mesh.userData.anchors as Vec2[])[i];
        const out = room !== undefined && at !== undefined;
        mesh.setMatrixAt(i, out && concealed(hidden, this.views, room, at) ? zero : (base[i] ?? m));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

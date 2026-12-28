import type { FloorModel } from "../world";
import type { PictureVisual } from "./pictures";
import type { SignColors } from "./plaques";
import * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Instances } from "./instancing";
import { offlineGltfLoader } from "./gltf";
import { onDay, polygonContains, type PersonLookInput, type Vec2, type WeekdayKey } from "../core";
import type { WindowConfig } from "../world";
import { Character } from "./character";
import { drawBadge, type NpcBadge } from "./badge";
import { drawSpeech } from "./speech";
import { MarkMaterials, USE_MARK_HEIGHT_M } from "./use-marks";

/** A placed furnishing as the renderer sees it (Work Week layout, SCR-033). */
export interface FurnishingVisual {
  readonly id: string;
  readonly floorId: string;
  /** The room it stands in; it hides with that room's contents. */
  readonly roomId: string;
  /** Footprint center, game meters. */
  readonly position: Vec2;
  /** Three.js Y rotation (minus the plan yaw). */
  readonly rotationY: number;
  readonly scale: number;
  /** Footprint (width, depth), meters, already scaled. */
  readonly size: Vec2;
  /** Key of a GLB in {@link SceneDecor.assets}; without it a built-in shape is drawn. */
  readonly asset?: string;
  /** `KHR_materials_variants` variant to show (palette). */
  readonly paletteId?: string;
  /** Furnishing kind, for the built-in shape. */
  readonly kind: string;
  readonly color?: string;
  /** The days it is there; every day when unset (SCR-1062). */
  readonly days?: readonly WeekdayKey[];
}

/** An NPC as the renderer sees it. */
export interface NpcVisual {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly position: Vec2;
  /** Plan facing angle. */
  readonly facing: number;
  readonly name: string;
  /** Job title shown under the name (empty hides it). */
  readonly title?: string;
  readonly personality: {
    readonly label: string;
    readonly color: string;
    readonly color2?: string;
  };
  /** How they speak in AI chat, when the person has their own (SCR-670). */
  readonly manner?: string;
  /** Looks (height, size, colors, hair, face); the default figure when unset. */
  readonly look?: PersonLookInput | undefined;
  /** Walks around, and may arrive from another floor (SCR-450). */
  readonly walker?: boolean;
  /** Walking right now (walkers, SCR-110); position, facing and room are then read every frame. */
  readonly moving?: boolean;
  /** Walk cycle phase (radians). */
  readonly phase?: number;
}

/** Surface colors (keys `floorId/roomId`); unset fields use the renderer's palette. */
export interface SurfaceFinishes {
  readonly defaultFloor: string | undefined;
  readonly defaultWall: string | undefined;
  readonly rooms: ReadonlyMap<string, { readonly floor?: string; readonly wall?: string }>;
  /** Door leaf colors by door id, and the color of every other door (SCR-975). */
  readonly doors?: ReadonlyMap<string, string>;
  readonly defaultDoor?: string | undefined;
  /** Colors of the wall signs, one set for the building. */
  readonly signs?: SignColors | undefined;
  /** Windows to draw on the floor (SCR-180); none when unset. */
  readonly windows?: WindowConfig;
}

/** Furnishings, NPCs, finishes and GLB files of a Work Week world. */
export interface SceneDecor {
  readonly finishes: SurfaceFinishes | undefined;
  /** The wall and floor pictures of a floor, once it is built (SCR-550). */
  readonly pictures?: (model: FloorModel) => readonly PictureVisual[];
  readonly furnishings: readonly FurnishingVisual[];
  readonly npcs: readonly NpcVisual[];
  readonly assets: ReadonlyMap<string, ArrayBuffer>;
  /** How the player looks (the variant's person); the default figure when unset. */
  readonly playerLook?: PersonLookInput | undefined;
}

/** Height of built-in shapes by furnishing kind. */
const BUILT_IN_HEIGHT: Readonly<Record<string, number>> = {
  food: 0.92,
  pickup: 1.6,
  furniture: 0.75,
  workstation: 0.75,
  seat: 0.45,
  water: 1.0,
  restroom: 0.45,
};
const BUILT_IN_COLOR: Readonly<Record<string, string>> = {
  food: "#C9B79C",
  pickup: "#9C8C74",
  furniture: "#B08A62",
  decor: "#4E8F5A",
};

/** One parsed GLB and its palette materials per mesh (in traversal order). */
interface Template {
  readonly scene: THREE.Group;
  readonly variants: readonly string[];
  /** For each mesh (traversal order): variant index → material. */
  readonly mappings: readonly ReadonlyMap<number, THREE.Material>[];
}

async function parseTemplate(bytes: ArrayBuffer): Promise<Template> {
  const gltf: GLTF = await offlineGltfLoader().parseAsync(bytes, "");
  const json = gltf.parser.json as {
    extensions?: { KHR_materials_variants?: { variants?: { name: string }[] } };
  };
  const variants = (json.extensions?.KHR_materials_variants?.variants ?? []).map((v) => v.name);
  const meshes: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => {
    if (o instanceof THREE.Mesh) meshes.push(o as THREE.Mesh);
  });
  const mappings = await Promise.all(
    meshes.map(async (mesh) => {
      const ext = (mesh.userData.gltfExtensions as Record<string, unknown> | undefined)
        ?.KHR_materials_variants as
        { mappings?: { material: number; variants: number[] }[] } | undefined;
      const map = new Map<number, THREE.Material>();
      for (const m of ext?.mappings ?? []) {
        const material = (await gltf.parser.getDependency(
          "material",
          m.material,
        )) as THREE.Material;
        for (const v of m.variants) map.set(v, material);
      }
      return map;
    }),
  );
  return { scene: gltf.scene, variants, mappings };
}

/** A copy of a template with `paletteId`'s materials (or the original ones). */
function instantiate(t: Template, paletteId: string | undefined): THREE.Object3D {
  const copy = t.scene.clone(true);
  const v = paletteId === undefined ? -1 : t.variants.indexOf(paletteId);
  let i = 0;
  copy.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const material = t.mappings[i]?.get(v);
    if (material) o.material = material;
    i += 1;
  });
  return copy;
}

function builtIn(f: FurnishingVisual): THREE.Object3D {
  const color = f.color ?? BUILT_IN_COLOR[f.kind] ?? "#B08A62";
  const material = new THREE.MeshLambertMaterial({ color });
  if (f.kind === "decor") {
    const g = new THREE.Group();
    const r = Math.min(f.size[0], f.size[1]) / 2;
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.7, r * 0.55, 0.4, 12),
      new THREE.MeshLambertMaterial({ color: "#8A6A50" }),
    );
    pot.position.y = 0.2;
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 1.1, 1), material);
    leaves.position.y = 0.4 + r;
    g.add(pot, leaves);
    return g;
  }
  const h = BUILT_IN_HEIGHT[f.kind] ?? 0.75;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(f.size[0], h, f.size[1]), material);
  mesh.position.y = h / 2;
  return mesh;
}

/** From an NPC label's center to the bottom of the quest mark above it (screen meters). */
const MARK_RISE_M = 0.4;

/** A drawn NPC. */
interface PersonView {
  character: Character;
  badge: THREE.Sprite;
  /** The quest mark over the label; hidden without one and while they speak. */
  mark: THREE.Sprite;
  visual: NpcVisual;
  bubble: THREE.Sprite | undefined;
  /** A wall is between them and the first-person eye: no labels (SCR-630). */
  unseen: boolean;
}

/** By room id, the floor seen through its window doors (SCR-1131). */
export type RoomViews = ReadonlyMap<string, readonly (readonly Vec2[])[]>;

/** Whether something at `at` in `roomId` is out of sight: a hidden room, away from any window. */
export function concealed(
  hidden: ReadonlySet<string>,
  views: RoomViews,
  roomId: string,
  at: Vec2,
): boolean {
  return hidden.has(roomId) && !(views.get(roomId) ?? []).some((v) => polygonContains(v, at));
}

/** Draws a world's furnishings and NPCs on the loaded floor (SCR-033). */
export class FurnishingLayer {
  readonly group = new THREE.Group();
  private templates = new Map<string, Template>();
  private decor: SceneDecor | undefined;
  private floorId = "";
  private elevation = 0;
  private day = 0;
  private items: { object: THREE.Object3D; roomId: string; own: boolean }[] = [];
  /** Height of each placed furnishing on the shown floor (m above the floor). */
  private tops = new Map<string, number>();
  private readonly instances = new Instances();
  private people = new Map<string, PersonView>();
  /** Text of each NPC's speech bubble (chat), kept across floor changes. */
  private speech = new Map<string, string>();
  private readonly markMaterials = new MarkMaterials(false);
  /** Called each time the furnishings and people have been made anew. */
  onShown: (() => void) | undefined;
  private badges = new Map<string, NpcBadge | undefined>();
  private hidden: ReadonlySet<string> = new Set();
  private views: RoomViews = new Map();

  /** Sets the world and parses its GLBs; redraws the floor when they are ready. */
  async setDecor(decor: SceneDecor): Promise<void> {
    this.decor = decor;
    const parsed = await Promise.all(
      [...decor.assets].map(async ([key, bytes]) => [key, await parseTemplate(bytes)] as const),
    );
    this.templates = new Map(parsed);
    this.show(this.floorId, this.elevation);
  }

  /** The finishes of the world, if any. */
  finishes(): SurfaceFinishes | undefined {
    return this.decor?.finishes;
  }

  /** The pictures of a floor's walls and floors. */
  pictures(model: FloorModel): readonly PictureVisual[] {
    return this.decor?.pictures?.(model) ?? [];
  }

  /** Shows the furnishings of `day` (0 = Monday). */
  setDay(day: number): void {
    if (day === this.day) return;
    this.day = day;
    this.show(this.floorId, this.elevation);
  }

  /** Shows the furnishings and NPCs of `floorId`. */
  show(floorId: string, elevation: number): void {
    this.clear();
    this.floorId = floorId;
    this.elevation = elevation;
    const decor = this.decor;
    if (!decor) return;
    for (const f of decor.furnishings) {
      if (f.floorId !== floorId || !onDay(f.days, this.day)) continue;
      const template = f.asset !== undefined ? this.templates.get(f.asset) : undefined;
      if (f.asset !== undefined && !template) continue; // still parsing
      const object = template ? instantiate(template, f.paletteId) : builtIn(f);
      if (template) object.scale.setScalar(f.scale);
      object.position.set(f.position[0], elevation, f.position[1]);
      object.rotation.y = f.rotationY;
      object.traverse((o) => {
        o.castShadow = true;
        o.receiveShadow = true;
        o.userData.pick = "box";
        o.userData.anchor = f.position;
      });
      this.items.push({ object, roomId: f.roomId, own: !template });
      this.tops.set(f.id, new THREE.Box3().setFromObject(object).max.y - elevation);
      this.group.add(object);
    }
    this.instances.gather(this.group, this.items);
    // Walkers are all made, hidden while elsewhere, so they can arrive from another floor.
    for (const c of decor.npcs) if (c.walker || c.floorId === floorId) this.addPerson(c);
    this.setHidden(this.hidden);
    this.onShown?.();
  }

  /** Forgets the pictures drawn in the style before; `show` draws them again. */
  restyle(): void {
    this.clear();
    this.markMaterials.dispose();
  }

  private addPerson(c: NpcVisual): void {
    const character = new Character(c.look, c.personality.color);
    character.update(
      c.position[0],
      this.elevation,
      c.position[1],
      c.facing,
      { state: "idle", phase: 0 },
      0,
    );
    character.root.traverse((o) => {
      o.userData.pick = "box";
      o.userData.anchor = c.position;
    });
    const badge = new THREE.Sprite(
      new THREE.SpriteMaterial({ depthTest: false, transparent: true }),
    );
    badge.renderOrder = 5;
    badge.position.set(c.position[0], this.elevation + 2.35, c.position[1]);
    const mark = new THREE.Sprite();
    mark.renderOrder = 5;
    mark.scale.set(USE_MARK_HEIGHT_M, USE_MARK_HEIGHT_M, 1);
    // At the label's own point, raised on screen (not in the office) so it sits clear of it from
    // any camera angle.
    mark.center.set(0.5, -MARK_RISE_M / USE_MARK_HEIGHT_M);
    mark.position.copy(badge.position);
    mark.userData.pick = "label";
    mark.userData.anchor = c.position;
    mark.visible = false;
    this.people.set(c.id, { character, badge, mark, visual: c, bubble: undefined, unseen: false });
    this.group.add(character.root, badge, mark);
    this.paintBadge(c.id);
    this.paintSpeech(c.id);
  }

  /** Makes an NPC's figure cheer or slump; with reduced motion it stays as it is (SCR-2300). */
  react(id: string, kind: "cheer" | "slump"): void {
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)
      return;
    this.people.get(id)?.character.react(kind);
  }

  /** Puts a chat bubble over an NPC (undefined clears it). */
  setSpeech(id: string, text: string | undefined): void {
    if (text === undefined) this.speech.delete(id);
    else this.speech.set(id, text);
    this.paintSpeech(id);
  }

  private paintSpeech(id: string): void {
    const p = this.people.get(id);
    if (!p) return;
    if (p.bubble) {
      this.group.remove(p.bubble);
      p.bubble.material.map?.dispose();
      p.bubble.material.dispose();
      p.bubble = undefined;
    }
    this.showPerson(p);
    const text = this.speech.get(id);
    if (text === undefined) return;
    const canvas = drawSpeech(text, p.visual.personality.color);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const bubble = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }),
    );
    bubble.renderOrder = 6;
    const h = canvas.height / 110;
    bubble.scale.set(canvas.width / 110, h, 1);
    // Above the badge (which spans 2.35 m up), the tail pointing down at the head.
    bubble.position.set(
      p.visual.position[0],
      this.elevation + 2.35 + 0.45 + h / 2,
      p.visual.position[1],
    );
    p.bubble = bubble;
    this.group.add(bubble);
    this.showPerson(p);
  }

  /** Sets what each NPC's badge shows (undefined hides it). */
  setBadges(badges: ReadonlyMap<string, NpcBadge | undefined>): void {
    this.badges = new Map(badges);
    for (const id of this.people.keys()) this.paintBadge(id);
  }

  private paintBadge(id: string): void {
    const p = this.people.get(id);
    if (!p) return;
    const material = p.badge.material;
    material.map?.dispose();
    const canvas = drawBadge(
      this.badges.get(id),
      p.visual.name,
      p.visual.title ?? "",
      p.visual.personality,
    );
    material.map = new THREE.CanvasTexture(canvas);
    material.map.colorSpace = THREE.SRGBColorSpace;
    material.needsUpdate = true;
    p.badge.scale.set(canvas.width / 110, canvas.height / 110, 1);
    const mark = this.badges.get(id)?.mark;
    p.mark.name = `person-mark:${id}:${mark ?? "none"}`;
    if (mark) p.mark.material = this.markMaterials.get(mark);
    this.showPerson(p);
  }

  /** How tall furnishing `id` of the shown floor is, once its model is there. */
  topOf(id: string): number | undefined {
    return this.tops.get(id);
  }

  /** Hides furnishings and NPCs in closed rooms (SCR-031). */
  setHidden(hidden: ReadonlySet<string>, views: RoomViews = this.views): void {
    this.hidden = hidden;
    this.views = views;
    for (const i of this.items)
      i.object.visible = !concealed(hidden, views, i.roomId, [
        i.object.position.x,
        i.object.position.z,
      ]);
    this.instances.show((i) => this.items[i]?.object.visible ?? false);
    for (const p of this.people.values()) this.showPerson(p);
  }

  private showPerson(p: PersonView): void {
    // A walker who left the floor (or the scene) is not drawn here.
    const shown =
      p.visual.floorId === this.floorId &&
      !concealed(this.hidden, this.views, p.visual.roomId, p.visual.position);
    p.character.root.visible = shown;
    const labels = shown && !p.unseen;
    p.badge.visible = labels;
    const hasMark = this.badges.get(p.visual.id)?.mark !== undefined;
    p.mark.visible = labels && hasMark && !this.speech.has(p.visual.id);
    if (p.bubble) p.bubble.visible = labels;
  }

  /**
   * Shows the labels of only the NPCs that `sees` finds at their plan position; without it
   * (third person) every NPC's labels show (SCR-630).
   */
  setSight(sees: ((x: number, z: number) => boolean) | undefined): void {
    for (const p of this.people.values()) {
      const unseen = p.character.root.visible && sees !== undefined && !sees(...p.visual.position);
      if (unseen === p.unseen) continue;
      p.unseen = unseen;
      this.showPerson(p);
    }
  }

  /** Ids of the NPCs whose label is shown. */
  labelled(): string[] {
    return [...this.people].filter(([, p]) => p.badge.visible).map(([id]) => id);
  }

  /**
   * Plays the NPCs' idle or walk animation and keeps walkers' badges, bubbles, pick anchors
   * and room visibility where they are now (SCR-110).
   */
  update(dt: number): void {
    for (const p of this.people.values()) {
      const c = p.visual;
      const [x, z] = c.position;
      p.character.update(
        x,
        this.elevation,
        z,
        c.facing,
        c.moving ? { state: "walk", phase: c.phase ?? 0 } : { state: "idle", phase: 0 },
        dt,
      );
      if (c.moving === undefined) continue;
      p.badge.position.set(x, p.badge.position.y, z);
      p.mark.position.set(x, p.mark.position.y, z);
      p.mark.userData.anchor = c.position;
      if (p.bubble) p.bubble.position.set(x, p.bubble.position.y, z);
      p.character.root.traverse((o) => {
        o.userData.anchor = c.position;
      });
      this.showPerson(p);
    }
  }

  private clear(): void {
    this.instances.clear(this.group);
    for (const i of this.items) {
      this.group.remove(i.object);
      // Built-in shapes own their geometry; GLB copies share their template's.
      if (i.own) {
        i.object.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            const mesh = o as THREE.Mesh;
            mesh.geometry.dispose();
            (mesh.material as THREE.Material).dispose();
          }
        });
      }
    }
    for (const p of this.people.values()) {
      this.group.remove(p.character.root, p.badge, p.mark);
      if (p.bubble) {
        this.group.remove(p.bubble);
        p.bubble.material.map?.dispose();
        p.bubble.material.dispose();
      }
      p.character.dispose();
      p.badge.material.map?.dispose();
      p.badge.material.dispose();
    }
    this.items = [];
    this.tops.clear();
    this.people.clear();
  }

  /** Frees GPU resources. */
  dispose(): void {
    this.clear();
    this.markMaterials.dispose();
  }
}

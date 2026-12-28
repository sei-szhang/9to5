import { dressSurfaces } from "../styles/scene";
import { type FloorModel } from "../../world";
import * as THREE from "three";
import { WallMesh, boxBatch, planGeometry } from "../meshes";
import { PALETTE } from "../palette";
import { CUTAWAY_CONFIG } from "../cutaway";
import { WindowMeshes } from "../windows";
import { plaqueMeshes } from "../plaques";
import { PictureMeshes } from "../pictures";
import { ConnectorLabels } from "../connector-labels";
import { ceilingMesh, showCeilings } from "../ceiling";
import { styleId } from "../styles/current";
import { UseMarks } from "../use-marks";
import { CollectibleSprites } from "../collectibles";
import { propGeometry } from "../props";
import { propTiles } from "../prop-tiles";
import { RendererDoors } from "./doors";
import { floorWindows, groundPlane, shade } from "./scenery";

const DOOR_PARTS = new Set(["lintel", "door-leaf", "elevator-frame", "elevator-panel"]);

/** Loading and disposing a floor. */
export abstract class RendererFloor extends RendererDoors {
  /** The floor on screen, to draw it again in another style. */
  protected model: FloorModel | undefined;

  loadFloor(model: FloorModel): void {
    this.disposeFloor();
    this.model = model;
    this.elevation = model.elevationM;
    this.doorPoints = model.doors.map((d) => d.position);
    const g = model.geometry;
    const group = new THREE.Group();
    const finishes = this.furnish.finishes();
    const roomFinish = (roomId: string | undefined) =>
      roomId === undefined ? undefined : finishes?.rooms.get(`${model.floorId}/${roomId}`);
    this.addSlabs(group, g.slabs, (s) => roomFinish(s.roomId)?.floor ?? finishes?.defaultFloor);
    group.add(groundPlane(model, this.elevation));
    if (g.decals.length > 0) {
      const decal = new THREE.Mesh(
        planGeometry(g.decals, this.elevation + 0.006),
        new THREE.MeshBasicMaterial({
          color: PALETTE.decal,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      group.add(decal);
    }
    // Windows are placed first: the walls are built with openings behind them.
    const placed = floorWindows(model, finishes?.windows);
    this.placedWindows = placed ?? [];
    this.walls = new WallMesh(
      g.walls,
      this.elevation,
      CUTAWAY_CONFIG.cutHeightM,
      (roomId) => roomFinish(roomId)?.wall ?? finishes?.defaultWall ?? PALETTE.wall,
      placed,
    );
    this.walls.mesh.userData.pick = "wall";
    this.walls.setMode(this.fullWalls() ? "fade" : "cut");
    group.add(this.walls.mesh, this.walls.ghost);
    this.cuts = new Float32Array(g.walls.length).fill(this.fullWalls() ? 0 : 1);
    this.walls.setCuts(this.cuts);
    const colors: Record<string, string> = {
      lintel: PALETTE.wall,
      "door-leaf": PALETTE.door,
      "elevator-frame": PALETTE.elevatorFrame,
      "elevator-panel": PALETTE.elevatorPanel,
      column: PALETTE.column,
      shaft: PALETTE.shaft,
      stair: PALETTE.stair,
      "stair-down": PALETTE.stairDown,
    };
    for (const batch of g.boxes) {
      const mesh = boxBatch(batch.instances, colors[batch.kind] ?? PALETTE.wall, this.elevation);
      if (mesh) {
        mesh.name = `boxes:${batch.kind}`;
        mesh.userData.pick = "box";
        mesh.userData.doorPart = DOOR_PARTS.has(batch.kind);
        // Lintels drop with the walls in cutaway view; hide them instead of cutting.
        if (batch.kind === "lintel") mesh.visible = this.fullWalls();
        group.add(mesh);
      }
    }
    if (placed) {
      this.windows = new WindowMeshes(placed, this.elevation);
      this.windows.setCuts(this.cuts, this.fullWalls());
      group.add(this.windows.group);
    }
    this.addPictures(group, model);
    this.addFloorLabels(group, model);
    this.addDoors(group, g.doors, model.config, finishes);
    this.addDoorFrames(group, g.doors, model.config);
    this.views = new Map(g.slabs.map((s) => [s.roomId, s.views]));
    this.furnish.setHidden(this.hiddenRooms, this.views);
    this.addRoomOverlays(group, g.slabs);
    this.addProps(group, g.props);
    for (const p of plaqueMeshes(g.plaques, this.elevation, finishes?.signs)) group.add(p);
    this.floorGroup = group;
    this.scene.add(group);
    this.furnish.show(model.floorId, this.elevation);
    dressSurfaces(this.scene, this.quality);
    this.outdoors.position.y = this.elevation - 0.05;
    this.follow.ready = false;
  }

  private addPictures(group: THREE.Group, model: FloorModel): void {
    this.pictures = new PictureMeshes(this.furnish.pictures(model), this.elevation, this.day);
    this.pictures.setCuts(this.cuts, this.fullWalls());
    this.pictures.setHidden(this.hiddenRooms);
    group.add(this.pictures.group);
  }

  /** The stair and elevator floor labels and the marks over usable items. */
  private addFloorLabels(group: THREE.Group, model: FloorModel): void {
    this.connectorLabels = new ConnectorLabels(model.connectors, this.elevation);
    group.add(this.connectorLabels.group);
    this.useMarks = new UseMarks(
      this.usables.filter((u) => u.floorId === model.floorId),
      this.elevation,
      model.wallHeightM,
      this.marks,
    );
    this.useMarks.setHidden(this.hiddenRooms);
    group.add(this.useMarks.group);
    this.collectibleSprites = new CollectibleSprites(
      this.collectibles.filter((c) => c.floorId === model.floorId),
      this.elevation,
    );
    this.collectibleSprites.setHidden(this.hiddenRooms);
    this.collectibleSprites.setCollected(this.collected);
    group.add(this.collectibleSprites.group);
    this.addCeiling(group, model);
  }

  /** The ceiling first person sees, in each room's own colors. */
  private addCeiling(group: THREE.Group, model: FloorModel): void {
    const finishes = this.furnish.finishes();
    const rooms = model.geometry.slabs.map((slab) => {
      const own = finishes?.rooms.get(`${model.floorId}/${slab.roomId}`);
      return {
        slab,
        floor: own?.floor ?? finishes?.defaultFloor ?? PALETTE.floor[slab.material],
        wall: own?.wall ?? finishes?.defaultWall ?? PALETTE.wall,
      };
    });
    this.ceiling = ceilingMesh(rooms, this.elevation + model.wallHeightM, styleId());
    this.ceiling.visible = Boolean(this.firstPerson);
    this.showCeilingRooms();
    group.add(this.ceiling);
  }

  /**
   * Only the ceilings that can be seen are drawn (SCR-2320): the player's room, open areas, rooms
   * behind an open door and rooms with glass to look in through. A shut room has none.
   */
  protected showCeilingRooms(): void {
    if (!this.ceiling) return;
    showCeilings(
      this.ceiling,
      (roomId) => !this.hiddenRooms.has(roomId) || (this.views.get(roomId)?.length ?? 0) > 0,
    );
  }

  /** Room floors batched by color: a Work Week finish, else the room type's palette color. */
  private addSlabs(
    group: THREE.Group,
    slabs: FloorModel["geometry"]["slabs"],
    finish: (s: FloorModel["geometry"]["slabs"][number]) => string | undefined,
  ): void {
    const byColor = new Map<string, (typeof slabs)[number][]>();
    for (const s of slabs) {
      const color = finish(s) ?? PALETTE.floor[s.material];
      byColor.set(color, [...(byColor.get(color) ?? []), s]);
    }
    for (const [color, list] of byColor) {
      const mesh = new THREE.Mesh(
        planGeometry(list, this.elevation + 0.001),
        new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
      );
      mesh.receiveShadow = true;
      mesh.userData.surface = "floor";
      group.add(mesh);
    }
  }

  /** A shaded slab over each closed room, shown while its contents are hidden (SCR-031). */
  private addRoomOverlays(group: THREE.Group, slabs: FloorModel["geometry"]["slabs"]): void {
    this.roomOverlays = new Map();
    const material = new THREE.MeshBasicMaterial({
      color: PALETTE.hiddenRoom,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const s of slabs) {
      if (!s.enclosed) continue;
      const mesh = new THREE.Mesh(planGeometry([shade(s)], this.elevation + 0.012), material);
      mesh.visible = this.hiddenRooms.has(s.roomId);
      mesh.renderOrder = 1;
      this.roomOverlays.set(s.roomId, mesh);
      group.add(mesh);
    }
  }

  private addProps(group: THREE.Group, props: FloorModel["geometry"]["props"]): void {
    const q = new THREE.Quaternion();
    for (const { kind, list } of propTiles(props)) {
      const mesh = new THREE.InstancedMesh(
        propGeometry(kind),
        new THREE.MeshLambertMaterial({ vertexColors: true }),
        list.length,
      );
      const matrices = list.map((p) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotationY);
        return new THREE.Matrix4().compose(
          new THREE.Vector3(p.position[0], this.elevation, p.position[1]),
          q,
          new THREE.Vector3(1, 1, 1),
        );
      });
      matrices.forEach((mat, i) => {
        mesh.setMatrixAt(i, mat);
      });
      mesh.userData.matrices = matrices;
      // Fixed now, over every instance: hiding a room later must not shrink what gets culled.
      mesh.computeBoundingSphere();
      this.propRooms.push({ mesh, rooms: list.map((p) => p.roomId) });
      mesh.castShadow = true;
      mesh.name = `props:${kind}`;
      mesh.userData.pick = "prop";
      mesh.userData.anchors = list.map((p) => p.position);
      group.add(mesh);
    }
  }

  protected disposeFloor(): void {
    this.scene.remove(this.floorGroup);
    this.walls = undefined;
    this.windows?.dispose();
    this.pictures?.dispose();
    this.pictures = undefined;
    this.windows = undefined;
    this.connectorLabels?.dispose();
    this.connectorLabels = undefined;
    this.doorFrames?.dispose();
    this.doorFrames = undefined;
    this.useMarks?.dispose();
    this.useMarks = undefined;
    this.collectibleSprites?.dispose();
    this.collectibleSprites = undefined;
    this.ceiling = undefined;
    this.doorBatches = [];
    this.propRooms = [];
    this.roomOverlays = new Map();
    this.floorGroup.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mesh = o as THREE.Mesh;
      mesh.geometry.dispose();
      const mats: THREE.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if ("map" in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
        mat.dispose();
      }
    });
    this.floorGroup = new THREE.Group();
  }
}

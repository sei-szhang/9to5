/**
 * Draws copies of one model together (SCR-2326). A hall with thirty identical stands was thirty
 * draw calls, twice that with shadows; as one instanced mesh it is one.
 */
import * as THREE from "three";
import type { Vec2 } from "../core";

/** Fewer copies than this are drawn as they are. */
export const MIN_COPIES = 2;

/** A placed furnishing: its object, at the plan position clicks on it name. */
export interface Placed {
  readonly object: THREE.Object3D;
}

/** One instanced mesh and, per instance, the furnishing it belongs to and where it stands. */
interface Batch {
  readonly mesh: THREE.InstancedMesh;
  readonly items: readonly number[];
  readonly matrices: readonly THREE.Matrix4[];
}

interface Copy {
  readonly item: number;
  readonly mesh: THREE.Mesh;
}

const NOWHERE = new THREE.Matrix4().makeScale(0, 0, 0);

/** The instanced copies of one floor. */
export class Instances {
  private batches: Batch[] = [];

  /**
   * Takes the meshes that share a shape and a material out of `items` and draws them together
   * into `group`. The objects stay in the scene, without those meshes.
   */
  gather(group: THREE.Group, items: readonly Placed[]): void {
    const found = new Map<string, Copy[]>();
    items.forEach(({ object }, item) => {
      object.updateMatrixWorld(true);
      object.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.children.length > 0) return;
        const mesh = o as THREE.Mesh;
        if (Array.isArray(mesh.material)) return;
        const key = `${mesh.geometry.uuid}/${mesh.material.uuid}`;
        const list = found.get(key);
        if (list) list.push({ item, mesh });
        else found.set(key, [{ item, mesh }]);
      });
    });
    for (const copies of found.values()) {
      if (copies.length >= MIN_COPIES) this.batches.push(batchOf(group, items, copies));
    }
  }

  /** Shows the instances of the furnishings `shown` picks. */
  show(shown: (item: number) => boolean): void {
    for (const { mesh, items, matrices } of this.batches) {
      items.forEach((item, i) => {
        mesh.setMatrixAt(i, shown(item) ? (matrices[i] ?? NOWHERE) : NOWHERE);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** Removes the instanced meshes; their shapes and materials belong to the models. */
  clear(group: THREE.Group): void {
    for (const { mesh } of this.batches) {
      group.remove(mesh);
      mesh.dispose();
    }
    this.batches = [];
  }
}

function batchOf(group: THREE.Group, items: readonly Placed[], copies: readonly Copy[]): Batch {
  const [first] = copies as readonly [Copy, ...Copy[]];
  const mesh = new THREE.InstancedMesh(first.mesh.geometry, first.mesh.material, copies.length);
  const matrices = copies.map((c) => c.mesh.matrixWorld.clone());
  const anchors: Vec2[] = [];
  copies.forEach((c, i) => {
    mesh.setMatrixAt(i, matrices[i] ?? NOWHERE);
    const at = items[c.item]?.object.position;
    anchors.push([at?.x ?? 0, at?.z ?? 0]);
    c.mesh.removeFromParent();
  });
  // Fixed now, over every instance: hiding a room later must not shrink what gets culled.
  mesh.computeBoundingSphere();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.pick = "box";
  mesh.userData.anchors = anchors;
  group.add(mesh);
  return { mesh, items: copies.map((c) => c.item), matrices };
}

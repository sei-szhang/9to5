import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Instances } from "./instancing";

describe("instanced copies (SCR-2326)", () => {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshLambertMaterial();
  const item = (x: number, m: THREE.Material = material): { object: THREE.Object3D } => {
    const object = new THREE.Group();
    object.position.set(x, 0, 2);
    object.add(new THREE.Mesh(geometry, m));
    return { object };
  };

  it("draws the same shape and material together, and hides one copy at a time", () => {
    const group = new THREE.Group();
    const odd = item(9, new THREE.MeshLambertMaterial());
    const items = [item(0), item(3), odd];
    group.add(...items.map((i) => i.object));
    const instances = new Instances();
    instances.gather(group, items);

    const drawn = group.children.filter((o) => o instanceof THREE.InstancedMesh);
    expect(drawn).toHaveLength(1);
    const mesh = drawn[0] as THREE.InstancedMesh;
    expect(mesh.count).toBe(2);
    expect(mesh.userData.anchors).toEqual([
      [0, 2],
      [3, 2],
    ]);
    // A model with no copy stays as it was.
    expect(odd.object.children).toHaveLength(1);
    expect(items[0]?.object.children).toHaveLength(0);

    const at = new THREE.Matrix4();
    instances.show((i) => i === 1);
    mesh.getMatrixAt(0, at);
    expect(at.determinant()).toBe(0);
    mesh.getMatrixAt(1, at);
    expect(new THREE.Vector3().setFromMatrixPosition(at).x).toBe(3);

    instances.clear(group);
    expect(group.children.filter((o) => o instanceof THREE.InstancedMesh)).toHaveLength(0);
  });
});

import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { compileInTurn, type Compiler } from "./compile";

/** A renderer whose programs take a moment; every material needs its own. */
function slow(): Compiler & { most: number; made: Set<string> } {
  const programs: string[] = [];
  let busy = 0;
  const it = {
    info: { programs },
    most: 0,
    made: new Set<string>(),
    compileAsync: async (object: THREE.Object3D) => {
      if (!(object instanceof THREE.Mesh)) return object;
      const { uuid } = object.material as THREE.Material;
      if (!it.made.has(uuid)) {
        it.made.add(uuid);
        programs.push(uuid);
        busy += 1;
        it.most = Math.max(it.most, busy);
        await new Promise((r) => setTimeout(r, 1));
        busy -= 1;
      }
      return object;
    },
  };
  return it;
}

function office(n: number): THREE.Scene {
  const scene = new THREE.Scene();
  const box = new THREE.BoxGeometry();
  for (let i = 0; i < n; i += 1) {
    const material = new THREE.MeshBasicMaterial();
    scene.add(new THREE.Mesh(box, material), new THREE.Mesh(box, material));
  }
  return scene;
}

describe("compiling shaders in turn (SCR-2382)", () => {
  it("compiles every material, no more than the limit together", async () => {
    const r = slow();
    await compileInTurn(r, office(10), new THREE.Camera(), 4, () => false);
    expect(r.made.size).toBe(10);
    expect(r.most).toBe(4);
  });

  it("stops when it is no longer wanted", async () => {
    const r = slow();
    await compileInTurn(r, office(10), new THREE.Camera(), 4, () => r.made.size >= 4);
    expect(r.made.size).toBe(4);
  });
});

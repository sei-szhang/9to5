import type * as THREE from "three";

/** What compiling needs of the renderer, so tests can pass their own. */
export type Compiler = Pick<THREE.WebGLRenderer, "compileAsync"> & {
  readonly info: { readonly programs: readonly unknown[] | null };
};

type Drawn = THREE.Object3D & { readonly material: THREE.Material | THREE.Material[] };

/** The things to compile: one per material, and per way its geometry is drawn. */
function samples(scene: THREE.Scene): THREE.Object3D[] {
  const seen = new Set<string>();
  const out: THREE.Object3D[] = [];
  scene.traverse((o) => {
    const material = (o as Partial<Drawn>).material;
    if (!material) return;
    const id = [material].flat().map((m) => m.uuid);
    const key = `${id.join()} ${"isInstancedMesh" in o ? "instanced" : o.type}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push(o);
  });
  return out;
}

/**
 * Compiles the scene's shaders at most about `atOnce` at a time, waiting for those before starting
 * more: a phone that compiles all of them together needs the memory for all together (SCR-2382).
 * Stops early once `cancelled` says so.
 */
export async function compileInTurn(
  renderer: Compiler,
  scene: THREE.Scene,
  camera: THREE.Camera,
  atOnce: number,
  cancelled: () => boolean,
): Promise<void> {
  const count = (): number => renderer.info.programs?.length ?? 0;
  let waiting: Promise<unknown>[] = [];
  let from = count();
  for (const object of samples(scene)) {
    if (cancelled()) return;
    const before = count();
    const done = renderer.compileAsync(object, camera, scene);
    // Most materials share a program that is there already.
    if (count() > before) waiting.push(done);
    if (count() - from < atOnce) continue;
    await Promise.all(waiting);
    waiting = [];
    from = count();
  }
  await Promise.all(waiting);
}

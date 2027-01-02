/**
 * The 3D box of the visual editors and previews: one WebGL canvas that follows its size, draws
 * while mounted and can be dragged sideways.
 */
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import * as THREE from "three";

/** What one preview puts on the stage. */
export interface StageScene {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  /** Moves what moves, before each frame; `dragging` while the pointer is held. */
  readonly tick?: (seconds: number, dragging: boolean) => void;
  /** A sideways drag, in pixels. */
  readonly drag?: (dx: number) => void;
  readonly dispose?: () => void;
}

/** A camera, and a scene lit from the sky and by one sun at `sunAt`. */
export function litScene(
  fov: number,
  sunAt: readonly [number, number, number],
  light: { readonly sky: number; readonly sun: number },
) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, light.sky));
  const sun = new THREE.DirectionalLight(0xffffff, light.sun);
  sun.position.set(...sunAt);
  scene.add(sun);
  return { scene, camera: new THREE.PerspectiveCamera(fov, 1, 0.01, 100) };
}

/** Reports sideways drags on `el`; returns whether one is going on, and how to stop listening. */
function dragging(el: HTMLElement, onDrag: (dx: number) => void) {
  let x: number | undefined;
  const down = (e: PointerEvent): void => {
    x = e.clientX;
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent): void => {
    if (x === undefined) return;
    onDrag(e.clientX - x);
    x = e.clientX;
  };
  const up = (): void => {
    x = undefined;
  };
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up };
  const each = (act: "addEventListener" | "removeEventListener"): void => {
    for (const [name, listener] of Object.entries(events)) el[act](name, listener as EventListener);
  };
  each("addEventListener");
  return {
    active: () => x !== undefined,
    stop: () => {
      each("removeEventListener");
    },
  };
}

/** Draws `made` in `el` until the returned function is called. */
function run(el: HTMLElement, renderer: THREE.WebGLRenderer, made: StageScene): () => void {
  renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio));
  el.appendChild(renderer.domElement);
  const resize = (): void => {
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    renderer.setSize(w, h, false);
    made.camera.aspect = w / h;
    made.camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();
  const drag = dragging(el, (dx) => made.drag?.(dx));
  let last = performance.now();
  let frame = 0;
  const tick = (now: number): void => {
    const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    made.tick?.(seconds, drag.active());
    renderer.render(made.scene, made.camera);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    drag.stop();
    made.dispose?.();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

/**
 * A stage built once by `make`, which `show` then updates: on mounting, and again whenever `key`
 * changes. Where the browser has no WebGL it says so instead.
 */
export function Stage<S extends StageScene>(props: {
  readonly make: () => S;
  readonly show: (stage: S) => void;
  readonly shown: unknown;
  readonly class: string;
  readonly label: string;
  readonly testId: string;
}): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<S | undefined>(undefined);
  const [problem, setProblem] = useState("");
  useEffect(() => {
    const el = host.current;
    if (!el) return undefined;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setProblem("This browser cannot draw 3D previews.");
      return undefined;
    }
    const made = props.make();
    const stop = run(el, renderer, made);
    stage.current = made;
    return () => {
      stage.current = undefined;
      stop();
    };
  }, []);
  useEffect(() => {
    if (stage.current) props.show(stage.current);
  }, [props.shown]);
  return (
    <div
      ref={host}
      class={props.class}
      role="img"
      aria-label={props.label}
      data-testid={props.testId}
    >
      {problem ? <p class="scn-detail__missing">{problem}</p> : null}
    </div>
  );
}

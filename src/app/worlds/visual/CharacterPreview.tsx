import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import * as THREE from "three";
import type { PersonLookInput } from "../../../core";
import { Character } from "../../../render";

/** The ring under the player's figure in the game. */
const RING = "#2f80ed";
/** Turning speed, radians per second. */
const SPIN = 0.7;

interface Stage {
  show: (look: PersonLookInput | undefined) => void;
  dispose: () => void;
}

/** The scene, its turning loop and dragging; `show` swaps in the figure of a look. */
function makeStage(el: HTMLElement, renderer: THREE.WebGLRenderer): Stage {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f98, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(2, 4, 4);
  scene.add(sun);
  // Framed for the tallest figure, so that the heights can be told apart.
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 1.45, 4.1);
  camera.lookAt(0, 0.98, 0);
  el.appendChild(renderer.domElement);
  const resize = (): void => {
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  resize();

  let figure: Character | undefined;
  // A character faces +x; this turns it to the camera.
  let facing = Math.PI / 2;
  let dragX: number | undefined;
  const down = (e: PointerEvent): void => {
    dragX = e.clientX;
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent): void => {
    if (dragX === undefined) return;
    facing -= (e.clientX - dragX) * 0.012;
    dragX = e.clientX;
  };
  const up = (): void => {
    dragX = undefined;
  };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);

  let last = performance.now();
  let frame = 0;
  const tick = (now: number): void => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (dragX === undefined) facing -= SPIN * dt;
    figure?.update(0, 0, 0, facing, { state: "idle", phase: 0 }, dt);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  const drop = (): void => {
    if (!figure) return;
    scene.remove(figure.root);
    figure.dispose();
  };
  return {
    show: (look) => {
      drop();
      figure = new Character(look, RING);
      figure.update(0, 0, 0, facing, { state: "idle", phase: 0 }, 0);
      scene.add(figure.root);
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      drop();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/** The person as the game draws them, turning on the spot; drag to turn them by hand. */
export function CharacterPreview(props: {
  readonly look: PersonLookInput | undefined;
  readonly label: string;
}): JSX.Element {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | undefined>(undefined);
  const [problem, setProblem] = useState("");
  const look = JSON.stringify(props.look ?? {});
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setProblem("This browser cannot draw 3D previews.");
      return;
    }
    renderer.setPixelRatio(Math.min(2, globalThis.devicePixelRatio));
    const made = makeStage(el, renderer);
    stage.current = made;
    return () => {
      made.dispose();
      stage.current = undefined;
    };
  }, []);
  useEffect(() => {
    stage.current?.show(JSON.parse(look) as PersonLookInput);
  }, [look]);
  return (
    <div
      ref={host}
      class="vis-stage"
      role="img"
      aria-label={props.label}
      data-testid="character-preview"
    >
      {problem ? <p class="scn-detail__missing">{problem}</p> : null}
    </div>
  );
}

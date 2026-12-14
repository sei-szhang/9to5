import * as THREE from "three";
import { SPIKE_CONFIG } from "../../../core";
import type { SpikeResult } from "../spike-types";

/** Side length of the box grid footprint, in world units. */
const FIELD_SIZE = 200;
const BOX_SIZE = 1.2;
const CAMERA_FOV_DEG = 30;
const CAMERA_DISTANCE = 260;
const ORBIT_RAD_PER_MS = 0.0002;

/** SP-4: renders 10k instanced boxes in a full-window canvas and measures the frame rate. */
export async function runSp4(): Promise<SpikeResult> {
  const started = performance.now();
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "SP-4 WebGL benchmark in progress");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    zIndex: "60",
  });
  document.body.append(canvas);
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    const { scene, camera } = buildScene(window.innerWidth / window.innerHeight);
    const frameMs = await measure((t) => {
      camera.position.set(
        Math.cos(t * ORBIT_RAD_PER_MS) * CAMERA_DISTANCE,
        CAMERA_DISTANCE * 0.8,
        Math.sin(t * ORBIT_RAD_PER_MS) * CAMERA_DISTANCE,
      );
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    });
    return summarize(frameMs, renderer, performance.now() - started);
  } finally {
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
}

function buildScene(aspect: number): { scene: THREE.Scene; camera: THREE.PerspectiveCamera } {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9ebee);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-1, 2, 1);
  scene.add(sun);
  const count = SPIKE_CONFIG.sp4BoxCount;
  const mesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(BOX_SIZE, BOX_SIZE, BOX_SIZE),
    new THREE.MeshLambertMaterial({ color: 0x9a7cc4 }),
    count,
  );
  const side = Math.ceil(Math.sqrt(count));
  const step = FIELD_SIZE / side;
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < count; i += 1) {
    const x = (i % side) * step - FIELD_SIZE / 2;
    const z = Math.floor(i / side) * step - FIELD_SIZE / 2;
    const height = 1 + ((i * 7919) % 5);
    matrix.makeScale(1, height, 1).setPosition(x, (height * BOX_SIZE) / 2, z);
    mesh.setMatrixAt(i, matrix);
  }
  scene.add(mesh);
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, aspect, 1, 2000);
  return { scene, camera };
}

/** Renders for warm-up plus measurement time; returns measured frame durations. */
function measure(draw: (t: number) => void): Promise<number[]> {
  return new Promise((resolve) => {
    const frames: number[] = [];
    const begin = performance.now();
    let last = begin;
    const tick = (now: number): void => {
      draw(now);
      const elapsed = now - begin;
      if (elapsed > SPIKE_CONFIG.sp4WarmupMs) frames.push(now - last);
      last = now;
      if (elapsed < SPIKE_CONFIG.sp4WarmupMs + SPIKE_CONFIG.sp4MeasureMs) {
        requestAnimationFrame(tick);
      } else {
        resolve(frames);
      }
    };
    requestAnimationFrame(tick);
  });
}

function summarize(
  frameMs: number[],
  renderer: THREE.WebGLRenderer,
  durationMs: number,
): SpikeResult {
  const total = frameMs.reduce((a, b) => a + b, 0);
  const fps = frameMs.length > 0 ? (frameMs.length * 1000) / total : 0;
  const sorted = [...frameMs].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  const gl = renderer.getContext();
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "unknown";
  return {
    id: "sp4",
    pass: fps >= SPIKE_CONFIG.sp4TargetFps,
    summary: `${fps.toFixed(1)} FPS average with ${SPIKE_CONFIG.sp4BoxCount.toLocaleString()} instanced boxes.`,
    details: {
      gpu,
      frames: frameMs.length,
      p95FrameMs: Number(p95.toFixed(1)),
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      viewport: `${window.innerWidth}×${window.innerHeight} @${renderer.getPixelRatio()}x`,
    },
    durationMs,
  };
}

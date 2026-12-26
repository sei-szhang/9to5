/**
 * The small things each style adds to the air (SCR-1891): specks that hang around the player and
 * marks left behind as they walk. A fixed pool of sprites, so the cost does not grow.
 */
import * as THREE from "three";
import { Rng, type StyleId } from "../../core";

type Shape = "dot" | "square" | "puff" | "star" | "loop" | "scrap";

/** One kind of particle. Sizes and speeds in meters and meters a second. */
interface Kind {
  readonly shape: Shape;
  readonly colors: readonly string[];
  readonly size: number;
  readonly life: number;
  /** Upward speed; negative falls. */
  readonly rise: number;
  readonly drift: number;
  readonly opacity: number;
  /** Height above the floor it starts at, lowest and highest. */
  readonly from: readonly [number, number];
  /** Born each second. */
  readonly rate: number;
  readonly glow?: boolean;
}

interface Air {
  /** Around the player, all the time. */
  readonly ambient?: Kind;
  /** Behind the player, while they walk. */
  readonly trail?: Kind;
}

const DUST = {
  shape: "dot",
  size: 0.05,
  life: 4,
  rise: 0.04,
  drift: 0.06,
  from: [0.3, 2.4],
} as const;
const LOW = { rise: 0.15, drift: 0.25, from: [0.02, 0.2] } as const;

/** What is in the air in each style. */
export const AIR: Readonly<Record<StyleId, Air>> = {
  lifelike: { ambient: { ...DUST, colors: ["#ffe9c4"], opacity: 0.55, rate: 8 } },
  comic: {
    trail: {
      ...LOW,
      shape: "puff",
      colors: ["#ffffff"],
      size: 0.34,
      life: 0.45,
      opacity: 0.95,
      rate: 14,
    },
  },
  pixel: {
    trail: {
      ...LOW,
      shape: "square",
      colors: ["#e8dcc0", "#b9a98c"],
      size: 0.14,
      life: 0.5,
      opacity: 1,
      rate: 10,
    },
  },
  storybook: {
    ambient: {
      ...DUST,
      shape: "star",
      colors: ["#ffd86a", "#fff0b8"],
      size: 0.12,
      life: 2.5,
      rise: 0.12,
      opacity: 1,
      rate: 7,
      glow: true,
    },
    trail: {
      ...LOW,
      shape: "star",
      colors: ["#ffd86a", "#c9a0ff"],
      size: 0.18,
      life: 0.9,
      rise: 0.4,
      opacity: 1,
      rate: 12,
      glow: true,
    },
  },
  sketch: {
    trail: {
      ...LOW,
      shape: "loop",
      colors: ["#33415e"],
      size: 0.3,
      life: 0.7,
      rise: 0.05,
      opacity: 0.8,
      rate: 9,
    },
  },
  noir: {
    ambient: { ...DUST, colors: ["#d8d6d0"], size: 0.035, rise: -0.03, opacity: 0.6, rate: 10 },
    trail: {
      ...LOW,
      shape: "puff",
      colors: ["#8a8a88"],
      size: 0.4,
      life: 1,
      opacity: 0.45,
      rate: 7,
    },
  },
  papercraft: {
    trail: {
      shape: "scrap",
      colors: ["#e86a5a", "#4a90c2", "#e8b54a", "#fffaf0"],
      size: 0.13,
      life: 0.9,
      rise: -0.7,
      drift: 0.7,
      opacity: 1,
      from: [0.4, 0.8],
      rate: 12,
    },
  },
  cyber: {
    ambient: {
      ...DUST,
      shape: "square",
      colors: ["#19d3e8", "#ff3fc0"],
      size: 0.04,
      life: 2.5,
      rise: 0.45,
      drift: 0,
      opacity: 0.9,
      from: [0.05, 0.6],
      rate: 9,
      glow: true,
    },
    trail: {
      ...LOW,
      shape: "square",
      colors: ["#19d3e8", "#ff3fc0"],
      size: 0.12,
      life: 0.6,
      rise: 0,
      drift: 0.05,
      opacity: 0.9,
      rate: 16,
      glow: true,
    },
  },
};

function paint(g: CanvasRenderingContext2D, shape: Shape): void {
  g.fillStyle = g.strokeStyle = "#fff";
  g.lineWidth = 4;
  g.beginPath();
  if (shape === "dot") g.arc(32, 32, 22, 0, Math.PI * 2);
  else if (shape === "square") g.rect(12, 12, 40, 40);
  else if (shape === "scrap") g.rect(8, 18, 48, 28);
  else if (shape === "star") {
    g.moveTo(32, 2);
    for (const [x, y] of [
      [62, 32],
      [32, 62],
      [2, 32],
      [32, 2],
    ] as const)
      g.quadraticCurveTo(32, 32, x, y);
  } else if (shape === "loop") g.ellipse(32, 32, 26, 16, 0.5, 0.4, Math.PI * 2);
  else
    for (const [x, y, r] of [
      [22, 38, 16],
      [38, 28, 20],
      [46, 42, 14],
    ] as const) {
      g.moveTo(x + r, y);
      g.arc(x, y, r, 0, Math.PI * 2);
    }
  if (shape === "loop") g.stroke();
  else g.fill();
}

function texture(shape: Shape): THREE.Texture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  if (!g) return null;
  paint(g, shape);
  return new THREE.CanvasTexture(canvas);
}

interface Speck {
  readonly sprite: THREE.Sprite;
  kind: Kind | undefined;
  age: number;
  readonly velocity: THREE.Vector3;
}

/** Where the player is this frame. */
export interface Walker {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly moving: boolean;
}

const POOL = 48;

/** Looks only, so a fixed seed will do. */
function dice(): () => number {
  const rng = new Rng(1891);
  return () => rng.next();
}

/** Whether the person asked their device for less motion. */
export const calmer = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The particles of the style in force. */
export class Effects {
  readonly root = new THREE.Group();
  private readonly specks: Speck[] = [];
  private readonly textures = new Map<Shape, THREE.Texture | null>();
  private readonly owed: [number, number] = [0, 0];
  private next = 0;

  constructor(
    private readonly air: Air,
    private readonly random: () => number = dice(),
  ) {
    this.root.name = "effects";
    for (let i = 0; i < POOL; i += 1) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ transparent: true, depthWrite: false }),
      );
      sprite.visible = false;
      this.root.add(sprite);
      this.specks.push({ sprite, kind: undefined, age: 0, velocity: new THREE.Vector3() });
    }
  }

  /** How many particles are showing. */
  get live(): number {
    return this.specks.filter((s) => s.sprite.visible).length;
  }

  tick(dt: number, walker: Walker): void {
    for (const s of this.specks) this.age(s, dt);
    this.feed(0, this.air.ambient, dt, walker, 3.5);
    if (walker.moving) this.feed(1, this.air.trail, dt, walker, 0.18);
  }

  dispose(): void {
    for (const s of this.specks) s.sprite.material.dispose();
    for (const t of this.textures.values()) t?.dispose();
  }

  private feed(slot: 0 | 1, kind: Kind | undefined, dt: number, at: Walker, spread: number): void {
    if (!kind) return;
    let owed = Math.min(this.owed[slot] + kind.rate * dt, 3);
    for (; owed >= 1; owed -= 1) this.spawn(kind, at, spread);
    this.owed[slot] = owed;
  }

  private spawn(kind: Kind, at: Walker, spread: number): void {
    const speck = this.specks[this.next];
    this.next = (this.next + 1) % POOL;
    if (!speck) return;
    const jitter = (): number => (this.random() - 0.5) * 2;
    speck.kind = kind;
    speck.age = 0;
    speck.velocity.set(jitter() * kind.drift, kind.rise, jitter() * kind.drift);
    const [low, high] = kind.from;
    speck.sprite.position.set(
      at.x + jitter() * spread,
      at.y + low + this.random() * (high - low),
      at.z + jitter() * spread,
    );
    let map = this.textures.get(kind.shape);
    if (map === undefined) this.textures.set(kind.shape, (map = texture(kind.shape)));
    const material = speck.sprite.material;
    material.map = map;
    material.color.set(kind.colors[Math.floor(this.random() * kind.colors.length)] ?? "#fff");
    material.blending = kind.glow ? THREE.AdditiveBlending : THREE.NormalBlending;
    material.rotation = kind.shape === "scrap" || kind.shape === "loop" ? this.random() * 6 : 0;
    material.opacity = 0;
    material.needsUpdate = true;
    speck.sprite.visible = true;
  }

  private age(speck: Speck, dt: number): void {
    const { kind, sprite } = speck;
    if (!kind || !sprite.visible) return;
    speck.age += dt;
    const k = speck.age / kind.life;
    if (k >= 1) {
      sprite.visible = false;
      return;
    }
    sprite.position.addScaledVector(speck.velocity, dt);
    // In and out, so nothing pops.
    sprite.material.opacity = kind.opacity * Math.min(1, k * 5, (1 - k) * 2);
    if (kind.shape === "scrap") sprite.material.rotation += dt * 5;
    sprite.scale.setScalar(kind.size * (kind.shape === "puff" ? 0.6 + k : 1));
  }
}

/** The style's particles, unless the person asked their device for less motion. */
export function styleEffects(style: StyleId): Effects | undefined {
  return calmer() ? undefined : new Effects(AIR[style]);
}

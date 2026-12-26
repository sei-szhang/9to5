/**
 * What a rendering style says about the drawn details: labels, signs, marks and floor markers.
 * Plain values only, so the painters can read them without depending on a style's meshes.
 */

/** Looks of the label over a coworker. */
export interface BadgeSkin {
  /** By what the badge offers (`NpcBadge.kind`). */
  readonly kind: Readonly<Record<"ambient" | "conversation" | "task" | "meeting", string>>;
  readonly ink: string;
  readonly plate: string;
  readonly plateInk: string;
  /** Corner radius of the availability badge and the name plate, canvas pixels. */
  readonly radius: number;
  readonly plateRadius: number;
  /** A heavy line around the badge and name plate; none when unset. */
  readonly outline?: string;
}

/** Looks of the canvas-drawn details. */
export interface Skin {
  /** CSS font family of everything drawn on a canvas. */
  readonly font: string;
  /** Size of label text against the usual, for wide or small faces. */
  readonly textScale: number;
  readonly badge: BadgeSkin;
  readonly speech: { readonly fill: string; readonly ink: string; readonly radius: number };
  /** Room signs, unless the world colors them itself. */
  readonly sign: { readonly board: string; readonly text: string; readonly radius: number };
  /** Stair and elevator labels on the floor. */
  readonly connector: {
    readonly fill: string;
    readonly ink: string;
    /** A rounded square instead of a disc. */
    readonly square: boolean;
  };
  readonly mark: {
    /** The "!" and "?" marks. */
    readonly quest: string;
    readonly computer: string;
    readonly rim: string;
    /** Marks sit on a plate of this color; none when unset. */
    readonly plate?: string;
    /** The plate is a many-pointed burst instead of a disc. */
    readonly burst?: boolean;
  };
  readonly knob: { readonly color: string; readonly lever: boolean };
  /** What lies under a person: an arrow outline, a thin ring, a wedge or square blocks. */
  readonly marker: "arrow" | "ring" | "wedge" | "blocks" | "rune";
}

/** The bright, rounded-box look the game started with. */
export const TOYBOX_SKIN: Skin = {
  font: "system-ui, sans-serif",
  textScale: 1,
  badge: {
    kind: { ambient: "#3D4652", conversation: "#2E6B57", task: "#8A5A14", meeting: "#5E35B1" },
    ink: "#ffffff",
    plate: "rgba(20, 24, 30, 0.78)",
    plateInk: "#ffffff",
    radius: 10,
    plateRadius: 8,
  },
  speech: { fill: "#ffffff", ink: "#1b1f27", radius: 12 },
  sign: { board: "#2b2f36", text: "#ffffff", radius: 0 },
  connector: { fill: "#14213D", ink: "#FFFFFF", square: false },
  mark: { quest: "#FFC21C", computer: "#4FD8FF", rim: "#14213D" },
  knob: { color: "#d9b95c", lever: false },
  marker: "arrow",
};

/** The default: restrained plates, brushed metal, plain lettering. */
export const LIFELIKE_SKIN: Skin = {
  font: '"9to5 Inter", system-ui, sans-serif',
  textScale: 1,
  badge: {
    kind: {
      ambient: "rgba(38, 44, 54, 0.92)",
      conversation: "rgba(30, 92, 70, 0.94)",
      task: "rgba(128, 82, 12, 0.94)",
      meeting: "rgba(82, 48, 156, 0.94)",
    },
    ink: "#ffffff",
    plate: "rgba(16, 18, 22, 0.6)",
    plateInk: "#ffffff",
    radius: 19,
    plateRadius: 17,
  },
  speech: { fill: "rgba(255, 255, 255, 0.95)", ink: "#15171c", radius: 18 },
  sign: { board: "#1c1f25", text: "#f2f4f7", radius: 10 },
  connector: { fill: "#1c1f25", ink: "#f2f4f7", square: true },
  mark: { quest: "#8a5a00", computer: "#0f5f86", rim: "#1b1d21", plate: "#ffffff" },
  knob: { color: "#b9bec6", lever: true },
  marker: "ring",
};

/** Cel shading: yellow and white with heavy black lines. */
export const COMIC_SKIN: Skin = {
  font: '"9to5 Bangers", "9to5 Comic", system-ui, sans-serif',
  textScale: 1.1,
  badge: {
    kind: { ambient: "#ffffff", conversation: "#7cf29a", task: "#ffd93b", meeting: "#c9a9ff" },
    ink: "#111111",
    plate: "#ffffff",
    plateInk: "#111111",
    radius: 19,
    plateRadius: 6,
    outline: "#111111",
  },
  speech: { fill: "#ffffff", ink: "#111111", radius: 24 },
  sign: { board: "#ffd93b", text: "#111111", radius: 14 },
  connector: { fill: "#111111", ink: "#ffd93b", square: false },
  mark: { quest: "#e3242b", computer: "#0b6fa8", rim: "#111111", plate: "#ffd93b", burst: true },
  knob: { color: "#ffd93b", lever: false },
  marker: "wedge",
};

/** A 16-bit console: navy boxes, square corners, a bitmap face. */
export const PIXEL_SKIN: Skin = {
  font: '"9to5 Pixel", monospace',
  textScale: 0.62,
  badge: {
    kind: { ambient: "#20243a", conversation: "#1f5c46", task: "#7a4a0c", meeting: "#4a2a8c" },
    ink: "#ffe25a",
    plate: "#20243a",
    plateInk: "#ffffff",
    radius: 0,
    plateRadius: 0,
    outline: "#f4f4f4",
  },
  speech: { fill: "#f4f4f4", ink: "#20243a", radius: 0 },
  sign: { board: "#2b3252", text: "#ffffff", radius: 0 },
  connector: { fill: "#20243a", ink: "#f4f4f4", square: true },
  mark: { quest: "#ffe25a", computer: "#6fe3ff", rim: "#20243a" },
  knob: { color: "#e8b04b", lever: false },
  marker: "blocks",
};

/** A fantasy tale: parchment, brown ink, brass and gem light. */
export const STORYBOOK_SKIN: Skin = {
  font: '"9to5 Cinzel", serif',
  textScale: 0.95,
  badge: {
    kind: { ambient: "#efddb0", conversation: "#bfe0b0", task: "#f2cf7a", meeting: "#d7c2f0" },
    ink: "#3a2410",
    plate: "#e9d3a0",
    plateInk: "#3a2410",
    radius: 16,
    plateRadius: 4,
    outline: "#4a2c18",
  },
  speech: { fill: "#f6e8c4", ink: "#3a2410", radius: 14 },
  sign: { board: "#5a3a1c", text: "#f6e8c4", radius: 8 },
  connector: { fill: "#3a2410", ink: "#f2cf7a", square: false },
  mark: { quest: "#7a4a12", computer: "#14546e", rim: "#2a1406", plate: "#ffcf4d" },
  knob: { color: "#c9a14a", lever: false },
  marker: "rune",
};

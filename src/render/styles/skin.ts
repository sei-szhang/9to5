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
}

/** Looks of the canvas-drawn details. */
export interface Skin {
  /** CSS font family of everything drawn on a canvas. */
  readonly font: string;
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
    /** Marks sit on a round plate of this color; none when unset. */
    readonly plate?: string;
  };
  readonly knob: { readonly color: string; readonly lever: boolean };
  /** A thin ring with an arc ahead instead of the arrow outline under a person. */
  readonly ringMarker: boolean;
}

/** The bright, rounded-box look the game started with. */
export const TOYBOX_SKIN: Skin = {
  font: "system-ui, sans-serif",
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
  ringMarker: false,
};

/** The default: restrained plates, brushed metal, plain lettering. */
export const LIFELIKE_SKIN: Skin = {
  font: '"9to5 Inter", system-ui, sans-serif',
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
  ringMarker: true,
};

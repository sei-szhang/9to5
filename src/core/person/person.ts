/**
 * Person attributes (round 3, item 14b, SCR-052): how a player or a colleague looks. Pure data and
 * the mapping from attributes to mesh parameters, so the renderer and the tests share one rule.
 */
/** Allowed heights. */
export const HEIGHTS = ["short", "medium", "tall"] as const;
/** Allowed body sizes. */
export const SIZES = ["small", "medium", "large"] as const;
/** Allowed faces. */
export const FACES = ["sad", "neutral", "happy"] as const;
/**
 * The expressions of the player's face, worst first (SCR-1470). They follow Reputation and are not
 * authored; `face` above is a colleague's own.
 */
export const MOODS = ["very-sad", "sad", "neutral", "happy", "very-happy"] as const;
/** How far past a border, as a share of the range, Reputation must go before the face changes. */
export const MOOD_BUFFER = 0.02;
/** Allowed clothes on the upper body (SCR-850). A dress also covers the lower body. */
export const TOPS = ["t-shirt", "long-shirt", "suit", "hoodie", "sleeveless", "dress"] as const;
/** Allowed clothes on the lower body (SCR-850). */
export const BOTTOMS = ["pants", "shorts", "skirt", "long-skirt"] as const;

/** A person's gender: which greeting voices are theirs (SCR-1210). */
export const GENDERS = ["female", "male", "neutral"] as const;
/** A `voice` that picks any of the gender's voices at each greeting. */
export const RANDOM_VOICE = "random";

/** A gender value. */
export type Gender = (typeof GENDERS)[number];

/** How a person sounds (SCR-1210). Stored with their looks. */
export interface PersonSound {
  /** Neutral when left out. */
  readonly gender?: Gender | undefined;
  /** A voice clip's id, or {@link RANDOM_VOICE}. */
  readonly voice?: string | undefined;
}

/** A height value. */
export type PersonHeight = (typeof HEIGHTS)[number];
/** A size value. */
export type PersonSize = (typeof SIZES)[number];
/** A face value. */
export type PersonFace = (typeof FACES)[number];
/** An expression of the player's face. */
export type Mood = (typeof MOODS)[number];
/** A top value. */
export type PersonTop = (typeof TOPS)[number];
/** A bottom value. */
export type PersonBottom = (typeof BOTTOMS)[number];

/** What a person looks like. "Body color" (`clothingColor`) is the color of the top. */
export interface PersonLook {
  readonly height: PersonHeight;
  readonly size: PersonSize;
  readonly skinColor: string;
  readonly clothingColor: string;
  readonly hair: boolean;
  readonly hairColor: string;
  readonly face: PersonFace;
  readonly top: PersonTop;
  readonly bottom: PersonBottom;
  readonly bottomColor: string;
}

/** The look of anyone whose attributes are not given (the pre-round-3 figure). */
export const DEFAULT_LOOK: PersonLook = {
  height: "medium",
  size: "medium",
  skinColor: "#e0b896",
  clothingColor: "#5b6470",
  hair: true,
  hairColor: "#3b2a20",
  face: "neutral",
  top: "long-shirt",
  bottom: "pants",
  bottomColor: "#2b2f36",
};

/** A look with some fields left out (as authored in JSON), and the person's sound. */
export type PersonLookInput = {
  readonly [K in keyof PersonLook]?: PersonLook[K] | undefined;
} & PersonSound;

/** Fills the gaps of a partial look with {@link DEFAULT_LOOK}. */
export function resolveLook(partial: PersonLookInput | undefined): PersonLook {
  const out: Record<string, unknown> = { ...DEFAULT_LOOK };
  for (const [k, v] of Object.entries(partial ?? {}))
    if (v !== undefined && k !== "gender" && k !== "voice") out[k] = v;
  return out as unknown as PersonLook;
}

/** Mesh parameters of a look. */
export interface LookParams {
  /** Vertical scale of the whole body (1 = 1.75 m). */
  readonly scaleY: number;
  /** Sideways scale (width and depth) of the whole body. */
  readonly scaleXZ: number;
  readonly skinColor: string;
  readonly clothingColor: string;
  readonly hairColor: string;
  readonly hasHair: boolean;
  readonly face: PersonFace;
  readonly top: PersonTop;
  readonly bottom: PersonBottom;
  readonly bottomColor: string;
}

const HEIGHT_SCALE: Readonly<Record<PersonHeight, number>> = { short: 0.88, medium: 1, tall: 1.12 };
const SIZE_SCALE: Readonly<Record<PersonSize, number>> = { small: 0.85, medium: 1, large: 1.25 };

/** Maps attributes to the numbers and colors the character mesh is built from. */
export function lookParams(look: PersonLook): LookParams {
  return {
    scaleY: HEIGHT_SCALE[look.height],
    scaleXZ: SIZE_SCALE[look.size],
    skinColor: look.skinColor,
    clothingColor: look.clothingColor,
    hairColor: look.hairColor,
    hasHair: look.hair,
    face: look.face,
    top: look.top,
    bottom: look.bottom,
    bottomColor: look.bottomColor,
  };
}

/** Eye height of the unscaled figure (head center, m). */
export const BASE_EYE_HEIGHT_M = 1.6;

/** Where a person's eyes are: the first-person camera scales with the height attribute. */
export function eyeHeightM(look: PersonLookInput | undefined): number {
  return BASE_EYE_HEIGHT_M * lookParams(resolveLook(look)).scaleY;
}

/**
 * The player's expression at a Reputation: where it sits between the scenario's minimum and `max`,
 * in five equal steps. With `previous`, a value just past a border keeps the face it had.
 */
export function moodFor(reputation: number, min: number, max: number, previous?: Mood): Mood {
  const share = max > min ? Math.min(1, Math.max(0, (reputation - min) / (max - min))) : 0;
  const step = 1 / MOODS.length;
  if (previous !== undefined) {
    const low = MOODS.indexOf(previous) * step;
    // The small term keeps a value on the border of the buffer from falling out by rounding.
    const slack = MOOD_BUFFER + 1e-9;
    if (share >= low - slack && share <= low + step + slack) return previous;
  }
  return MOODS[Math.min(MOODS.length - 1, Math.floor(share / step + 1e-9))] ?? "neutral";
}

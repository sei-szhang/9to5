import { z } from "zod";
import { LLM_CONFIG } from "../config/app-config";
import { domainError, err, ok, type Result } from "../result";

/** Current `Settings` schema version (doc 03 §5). */
export const SETTINGS_SCHEMA_VERSION = 2;

/** Graphics quality presets (doc 07 §6). */
export const GRAPHICS_QUALITIES = ["low", "medium", "high"] as const;
/** Frame rate caps: frames a second, none, or 30 while the frame rate is unsteady. */
export const FPS_CAPS = ["off", "60", "30", "auto"] as const;
/** A frame rate limit setting. */
export type FpsCap = (typeof FPS_CAPS)[number];
/** The rendering styles the game can draw. */
export const STYLE_IDS = [
  "lifelike",
  "comic",
  "pixel",
  "storybook",
  "sketch",
  "noir",
  "papercraft",
  "cyber",
] as const;
/** A rendering style. */
export type StyleId = (typeof STYLE_IDS)[number];
/** What each style is called. */
export const STYLE_NAMES: Readonly<Record<StyleId, string>> = {
  lifelike: "Lifelike",
  comic: "Comic",
  pixel: "Pixel",
  storybook: "Storybook",
  sketch: "Sketch",
  noir: "Noir",
  papercraft: "Papercraft",
  cyber: "Cyber",
};
/** The style of a world that names none. */
export const DEFAULT_STYLE: StyleId = "lifelike";

/** The style things are drawn in: the player's pick, else the world's, else {@link DEFAULT_STYLE}. */
export const styleInForce = (picked: StyleId | undefined, world: StyleId | undefined): StyleId =>
  picked ?? world ?? DEFAULT_STYLE;

/** Play-screen UI scale choices: automatic, or a fixed percentage (SCR-250). */
export const UI_SCALES = [
  "auto",
  "60",
  "70",
  "80",
  "90",
  "100",
  "110",
  "120",
  "130",
  "140",
] as const;

/**
 * Parts of the Play screen with a UI scale of their own (SCR-1462). "auto" follows the master
 * scale; a percentage multiplies it.
 */
export const UI_AREAS = [
  "topLeft",
  "topRight",
  "bottomLeft",
  "bottomCenter",
  "bottomRight",
] as const;
/** One of {@link UI_AREAS}. */
export type UiArea = (typeof UI_AREAS)[number];

// A size no longer offered falls back, rather than losing every other setting.
const areaScale = z.enum(UI_SCALES).default("auto").catch("auto");

/**
 * How fast a run plays (SCR-1110): the clock and everything that moves in the office run at this
 * factor of normal speed, so what fits into a game hour is the same at every setting.
 */
export const GAME_SPEEDS = ["very-slow", "slow", "normal", "fast", "very-fast"] as const;
/** One step of the game speed slider. */
export type GameSpeed = (typeof GAME_SPEEDS)[number];
/** What each speed multiplies the world's time by. */
export const GAME_SPEED_FACTORS: Readonly<Record<GameSpeed, number>> = {
  "very-slow": 0.6,
  slow: 0.8,
  normal: 1,
  fast: 1.2,
  "very-fast": 1.4,
};

/** How fast a spoken line appears in the interaction panel, one word at a time (SCR-1881). */
export const TEXT_SPEEDS = ["slow", "normal", "fast", "instant"] as const;
/** One of {@link TEXT_SPEEDS}. */
export type TextSpeed = (typeof TEXT_SPEEDS)[number];

/** Endpoint is empty (not configured) or an http(s) URL. */
const endpointSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value), {
    error: "Endpoint must be an http:// or https:// URL",
  });

/** Zod schema for `Settings` (doc 03 §5). Missing fields take their defaults. */
export const settingsSchema = z.object({
  schemaVersion: z.literal(SETTINGS_SCHEMA_VERSION).default(SETTINGS_SCHEMA_VERSION),
  llm: z
    .object({
      endpoint: endpointSchema.default(""),
      model: z.string().trim().default(""),
      apiKey: z.string().default(""),
      /** On stores the key with the settings; off keeps it only until the page closes (SCR-1361). */
      rememberKey: z.boolean().default(false),
      timeoutMs: z
        .number()
        .int()
        .min(LLM_CONFIG.minTimeoutMs)
        .max(LLM_CONFIG.maxTimeoutMs)
        .default(LLM_CONFIG.defaultTimeoutMs),
      /** Off keeps the connection settings but sends nothing (human feedback). */
      enabled: z.boolean().default(true),
    })
    .prefault({}),
  graphics: z
    .object({
      quality: z.enum(GRAPHICS_QUALITIES).default("high"),
      /** The style the player picked; left out, each world is drawn in its own (SCR-1950). */
      styleChoice: z.enum(STYLE_IDS).optional().catch(undefined),
      lowWalls: z.boolean().default(false),
      minimap: z.boolean().default(true),
      /** Camera turn speed multiplier for drags. */
      cameraRotationSpeed: z.number().min(0.25).max(3).default(1),
      /** The most frames drawn a second while playing; `auto` drops to 30 when unsteady. */
      fpsCap: z.enum(FPS_CAPS).default("off"),
      /** Performance overlay while playing (replaces the F3 hotkey). */
      perfStats: z.boolean().default(false),
    })
    .prefault({}),
  game: z
    .object({
      speed: z.enum(GAME_SPEEDS).default("normal"),
      textSpeed: z.enum(TEXT_SPEEDS).default("normal"),
      /** A short buzz on a reward or loss, where the device can (SCR-2300). */
      vibrate: z.boolean().default(true),
      seed: z.number().int().nonnegative().optional(),
      /** The controls overlay and the dialogs that explain each first (SCR-2480). */
      inGameHelp: z.boolean().default(true),
    })
    .prefault({}),
  /** Sound while playing (SCR-820): a mute switch and a volume, 0 to 1, per kind. */
  audio: z
    .object({
      muted: z.boolean().default(false),
      music: z.number().min(0).max(1).default(0.5),
      effects: z.number().min(0).max(1).default(0.8),
      voices: z.number().min(0).max(1).default(0.8),
      /** The music player of the main menu (SCR-821). */
      menu: z
        .object({
          muted: z.boolean().default(false),
          repeat: z.boolean().default(false),
          shuffle: z.boolean().default(false),
        })
        .prefault({}),
    })
    .prefault({}),
  ui: z
    .object({
      /** The master scale (SCR-250). */
      scale: z.enum(UI_SCALES).default("100").catch("100"),
      areas: z
        .object({
          topLeft: areaScale,
          topRight: areaScale,
          bottomLeft: areaScale,
          bottomCenter: areaScale,
          bottomRight: areaScale,
        })
        .prefault({}),
    })
    .prefault({}),
});

/** User settings. Stored locally; never exported (doc 03 §6). */
export type Settings = z.infer<typeof settingsSchema>;

/** Returns a fresh default `Settings` object. */
export function defaultSettings(): Settings {
  return settingsSchema.parse({});
}

/** Validates untrusted settings data, filling defaults for missing fields (FR-BLD-03). */
export function parseSettings(data: unknown): Result<Settings> {
  const parsed = settingsSchema.safeParse(keepingStoredKey(upgraded(data ?? {})));
  if (parsed.success) {
    return ok(parsed.data);
  }
  const issue = parsed.error.issues[0];
  const where = issue ? issue.path.join(".") : "";
  return err(
    domainError("SETTINGS_INVALID", `${where || "settings"}: ${issue?.message ?? "invalid"}`),
  );
}

/**
 * Version 1 stored the old default, Medium, along with whatever else was changed, so it cannot
 * be told from a pick: it moves to the new default, High (SCR-2190). Low stays.
 */
function upgraded(data: unknown): unknown {
  const old = data as { schemaVersion?: unknown; graphics?: { quality?: unknown } } | null;
  if (old?.schemaVersion !== 1) return data;
  const { quality, ...graphics } = old.graphics ?? {};
  return {
    ...old,
    schemaVersion: SETTINGS_SCHEMA_VERSION,
    graphics: quality === "medium" ? graphics : old.graphics,
  };
}

/** A key saved before the choice existed stays saved: it counts as remembered. */
function keepingStoredKey(data: unknown): unknown {
  const llm = (data as { llm?: { apiKey?: unknown; rememberKey?: unknown } } | null)?.llm;
  if (!llm || llm.rememberKey !== undefined) return data;
  if (typeof llm.apiKey !== "string" || llm.apiKey === "") return data;
  return { ...(data as object), llm: { ...llm, rememberKey: true } };
}

/** The settings as they are written to storage: a key that is not to be remembered is left out. */
export function settingsToStore(settings: Settings): Settings {
  if (settings.llm.rememberKey) return settings;
  return { ...settings, llm: { ...settings.llm, apiKey: "" } };
}

/** True when an LLM endpoint is configured. */
export function isLlmConfigured(settings: Settings): boolean {
  return settings.llm.enabled && settings.llm.endpoint !== "";
}

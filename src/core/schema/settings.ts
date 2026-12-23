import { z } from "zod";
import { LLM_CONFIG } from "../config/app-config";
import { domainError, err, ok, type Result } from "../result";

/** Current `Settings` schema version (doc 03 §5). */
export const SETTINGS_SCHEMA_VERSION = 1;

/** Graphics quality presets (doc 07 §6). */
export const GRAPHICS_QUALITIES = ["low", "medium", "high"] as const;

/** Play-screen UI scale choices: automatic, or a fixed percentage (SCR-250). */
export const UI_SCALES = ["auto", "80", "90", "100", "115", "130"] as const;

/**
 * How fast a run plays (SCR-1110): the clock and everything that moves in the world run at this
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
      quality: z.enum(GRAPHICS_QUALITIES).default("medium"),
      lowWalls: z.boolean().default(false),
      minimap: z.boolean().default(true),
      /** Camera turn speed multiplier for drags. */
      cameraRotationSpeed: z.number().min(0.25).max(3).default(1),
      /** Performance overlay while playing (replaces the F3 hotkey). */
      perfStats: z.boolean().default(false),
    })
    .prefault({}),
  game: z
    .object({
      speed: z.enum(GAME_SPEEDS).default("normal"),
      seed: z.number().int().nonnegative().optional(),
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
      scale: z.enum(UI_SCALES).default("100"),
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
  const parsed = settingsSchema.safeParse(data ?? {});
  if (parsed.success) {
    return ok(parsed.data);
  }
  const issue = parsed.error.issues[0];
  const where = issue ? issue.path.join(".") : "";
  return err(
    domainError("SETTINGS_INVALID", `${where || "settings"}: ${issue?.message ?? "invalid"}`),
  );
}

/** True when an LLM endpoint is configured. */
export function isLlmConfigured(settings: Settings): boolean {
  return settings.llm.enabled && settings.llm.endpoint !== "";
}

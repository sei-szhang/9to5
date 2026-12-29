import { describe, expect, it } from "vitest";
import {
  defaultSettings,
  isLlmConfigured,
  parseSettings,
  settingsSchema,
  styleInForce,
} from "./settings";

describe("Settings schema (doc 03 §5)", () => {
  it("moves a version 1 store off the old default quality (SCR-2190)", () => {
    const quality = (stored: unknown): unknown => {
      const r = parseSettings(stored);
      return r.ok && r.value.graphics.quality;
    };
    expect(quality({ schemaVersion: 1, graphics: { quality: "medium" } })).toBe("high");
    expect(quality({ schemaVersion: 1, graphics: { quality: "low" } })).toBe("low");
    expect(quality({ schemaVersion: 2, graphics: { quality: "medium" } })).toBe("medium");
  });

  it("FR-PLT-01 provides defaults for every field, including Phase 2 settings", () => {
    const settings = defaultSettings();
    expect(settings).toEqual({
      schemaVersion: 2,
      llm: {
        endpoint: "",
        model: "",
        apiKey: "",
        rememberKey: false,
        timeoutMs: 30_000,
        enabled: true,
      },
      graphics: {
        quality: "high",
        lowWalls: false,
        minimap: true,
        cameraRotationSpeed: 1,
        perfStats: false,
        fpsCap: "off",
      },
      game: { speed: "normal", textSpeed: "normal", vibrate: true, inGameHelp: true },
      audio: {
        muted: false,
        music: 0.5,
        effects: 0.8,
        voices: 0.8,
        menu: { muted: false, repeat: false, shuffle: false },
      },
      ui: {
        scale: "100",
        areas: {
          topLeft: "auto",
          topRight: "auto",
          bottomLeft: "auto",
          bottomCenter: "auto",
          bottomRight: "auto",
        },
      },
    });
  });

  it("drops a picked style that no longer exists, keeping the other settings", () => {
    const result = parseSettings({ graphics: { quality: "low", styleChoice: "toybox" } });
    expect(result.ok && result.value.graphics).toMatchObject({ quality: "low" });
    expect(result.ok && result.value.graphics.styleChoice).toBeUndefined();
  });

  it("draws in the player's pick, else the world's style, else Lifelike (SCR-1950)", () => {
    expect(styleInForce("noir", "comic")).toBe("noir");
    expect(styleInForce(undefined, "comic")).toBe("comic");
    expect(styleInForce(undefined, undefined)).toBe("lifelike");
  });

  it("FR-BLD-03 fills missing nested fields from defaults", () => {
    const result = parseSettings({ graphics: { quality: "low" } });
    expect(result.ok && result.value.graphics).toEqual({
      quality: "low",
      lowWalls: false,
      minimap: true,
      cameraRotationSpeed: 1,
      perfStats: false,
      fpsCap: "off",
    });
  });

  it("FR-BLD-03 treats null and undefined as empty settings", () => {
    expect(parseSettings(null)).toEqual({ ok: true, value: defaultSettings() });
    expect(parseSettings(undefined)).toEqual({ ok: true, value: defaultSettings() });
  });

  it("NFR-SEC-01 rejects a non-http endpoint", () => {
    const result = parseSettings({ llm: { endpoint: "javascript:alert(1)" } });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error.code).toBe("SETTINGS_INVALID");
    expect(!result.ok && result.error.message).toContain("llm.endpoint");
  });

  it("NFR-SEC-01 rejects wrong types and unknown enum values", () => {
    expect(parseSettings({ graphics: { quality: "ultra" } }).ok).toBe(false);
    expect(parseSettings({ llm: { timeoutMs: "soon" } }).ok).toBe(false);
    expect(parseSettings({ schemaVersion: 3 }).ok).toBe(false);
  });

  it("accepts http and https endpoints and trims whitespace", () => {
    const result = parseSettings({ llm: { endpoint: "  http://10.0.0.5:8080/api  " } });
    expect(result.ok && result.value.llm.endpoint).toBe("http://10.0.0.5:8080/api");
    expect(settingsSchema.safeParse({ llm: { endpoint: "https://llm.local/v1" } }).success).toBe(
      true,
    );
  });

  it("reports whether the LLM is configured", () => {
    const settings = defaultSettings();
    expect(isLlmConfigured(settings)).toBe(false);
    settings.llm.endpoint = "http://localhost:3000/api";
    expect(isLlmConfigured(settings)).toBe(true);
    settings.llm.enabled = false; // keeps the endpoint, sends nothing
    expect(isLlmConfigured(settings)).toBe(false);
  });
});

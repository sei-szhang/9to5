import { describe, expect, it } from "vitest";
import { bundledFolder } from "../../app/worlds/bundled";
import { openFolder } from "../../app/worlds/open";
import { soundPrompts, withFoundSounds, withSoundList } from "../../app/worlds/sound-list";
import { audioFileProblem, SOUND_CUES, type SoundLayout } from "../../workweek";
import { builtinBytes, BUILTIN_URLS, UI_SOUNDS } from "./builtin";
import { worldSounds, soundPlan } from "./plan";
import { CUE_GAP_MS, SoundPlayer, UI_GAP_MS } from "./player";

// Their folder may be deleted (SCR-1212).
const HAS_ELEVENLABS = BUILTIN_URLS.has("game-hello-soft-f");

const clips = new Map(["a", "b", "v1", "v2"].map((id) => [id, new Uint8Array(1)]));
const layout: SoundLayout = {
  format: "9to5-sound-layout",
  version: 1,
  id: "s",
  buildingId: "fb",
  music: {
    default: "a",
    floors: [
      { floorId: "f2", clipId: "b" },
      { floorId: "f3", clipId: "gone" },
    ],
  },
  effects: [{ cue: "door", clipIds: ["gone", "a"] }],
  greetings: { voices: ["v1", "v2", "gone"], people: [{ personId: "ann", clipId: "v2" }] },
};

describe("the sound plan (SCR-820)", () => {
  const plan = soundPlan(layout, clips);

  it("gives each floor its music, else the default, and falls back to built-in effects", () => {
    expect(plan.musicOf("f2")).toBe("b");
    expect(plan.musicOf("f1")).toBe("a");
    expect(plan.musicOf("f3")).toBe("a");
    expect(plan.effects("door")).toEqual(["a"]);
    expect(plan.effects("mail")).toEqual(["game-mail"]);
    const bare = soundPlan(undefined, new Map());
    expect(bare.musicOf("f1")).toBeUndefined();
    expect(bare.effects("door")).toEqual(["game-door", "game-door-2"]);
    // Without the voices' folder a greeting is text only (SCR-1312).
    expect(bare.voiceOf("bo", () => 0) !== undefined).toBe(HAS_ELEVENLABS);
  });

  it("shares out the world's own voices, or uses the one an NPC is given", () => {
    const first = () => 0;
    const last = () => 0.999;
    expect(plan.voiceOf("ann", first)).toBe("v2");
    expect(["v1", "v2"]).toContain(plan.voiceOf("bo", first));
    expect(plan.voiceOf("bo", last)).toBe(plan.voiceOf("bo", first));
  });

  it.runIf(HAS_ELEVENLABS)("picks a random voice of the gender at each greeting (SCR-1210)", () => {
    const cast = {
      npcs: new Map([
        ["f", { gender: "female" as const }],
        ["m", { gender: "male" as const, voice: "random" }],
        ["n", { gender: "neutral" as const }],
        ["set", { gender: "male" as const, voice: "game-hello-rough-m" }],
      ]),
      player: { voice: "game-hello-soft-f" },
    };
    const voiced = soundPlan(undefined, new Map(), cast);
    const all = (id: string) =>
      new Set(Array.from({ length: 20 }, (_, i) => voiced.voiceOf(id, () => i / 20)));
    expect([...all("f")].every((v) => v?.endsWith("-f"))).toBe(true);
    expect(all("f").size).toBe(4);
    expect([...all("m")].every((v) => v?.endsWith("-m"))).toBe(true);
    expect(all("m").size).toBe(4);
    expect(all("n").size).toBe(8);
    expect([...all("set")]).toEqual(["game-hello-rough-m"]);
    expect(voiced.playerVoice(() => 0)).toBe("game-hello-soft-f");
    // Furnishings are opened too, and have no voice.
    expect(voiced.voiceOf("desk", () => 0)).toBeUndefined();
  });

  it.runIf(HAS_ELEVENLABS)("takes a retired voice as a random one of the gender (SCR-1312)", () => {
    const npcs = new Map([
      ["old", { gender: "male" as const, voice: "game-hello-low", personId: "old" }],
    ]);
    const voiced = soundPlan(undefined, new Map(), { npcs });
    expect(voiced.voiceOf("old", () => 0)).toBe("game-hello-rough-m");
    expect(voiced.voiceOf("old", () => 0.99)).toBe("game-hello-profound-m");
  });

  it("does not repeat a cue at once, and needs no audio device to keep track", () => {
    let now = 0;
    const player = new SoundPlayer(
      plan,
      { muted: false, music: 1, effects: 1, voices: 1 },
      { context: () => undefined, now: () => now, random: () => 0 },
    );
    player.setFloor("f2");
    player.cue("door");
    player.cue("door");
    now = CUE_GAP_MS;
    player.cue("door");
    player.cue("mail");
    player.unlock();
    expect(player.played).toEqual(["music:b", "door", "door", "mail"]);
  });
});

describe("the Full World Test's sounds", () => {
  it("loads every cue, floor and voice", () => {
    const folder = bundledFolder("preset/full-world-test");
    const opened = folder && openFolder(folder, { now: "2026-12-22T00:00:00Z", appVersion: "t" });
    if (opened?.kind !== "world") throw new Error("not opened");
    const plan = worldSounds(opened.world);
    for (const cue of SOUND_CUES) expect(plan?.effects(cue).length, cue).toBeGreaterThan(0);
    expect(plan?.musicOf("f2-floor")).toBe("game-first-light");
    expect(plan?.musicOf("f1-floor")).toBe("game-clock-in");
    const bytes = plan?.clips.get("game-door");
    expect(bytes && audioFileProblem("x.mp3", bytes)).toBeUndefined();
    expect(bytes && audioFileProblem("x.wav", bytes)).toContain("not the kind");
  });
});

describe("the sound list for an audio AI", () => {
  const texts = new Map(
    [...(bundledFolder("preset/full-world-test")?.files ?? [])]
      .filter(([path]) => !path.includes("audio") && !path.includes("sounds"))
      .map(([path, doc]) => [path, JSON.stringify(doc)]),
  );

  it("adds a clip for every floor, cue and voice, and keeps what is there", () => {
    const made = withSoundList(texts);
    const all = new Map([...texts, ...made]);
    expect(withSoundList(all).size).toBe(0);
    const bank = JSON.parse(made.get("lib/audio-bank.json") ?? "") as { clips: { id: string }[] };
    expect(bank.clips.map((c) => c.id)).toEqual(
      expect.arrayContaining(["door", "door-2", "elevator", "hello-mid"]),
    );
    const prompts = soundPrompts(all);
    for (const c of bank.clips) expect(prompts).toContain(`${c.id}.mp3`);
    expect(prompts).toContain("This track plays on:");
  });

  it("lists only the files that are there, since a world cannot name a missing one", () => {
    expect(withFoundSounds(texts, new Map()).size).toBe(0);
    const wav = new TextEncoder().encode("RIFF0000WAVE");
    const made = withFoundSounds(texts, new Map([["lib/audio/door.wav", wav]]));
    const bank = JSON.parse(made.get("lib/audio-bank.json") ?? "") as { clips: unknown[] };
    expect(bank.clips).toEqual([expect.objectContaining({ id: "door", file: "audio/door.wav" })]);
    const layout = JSON.parse(made.get("cfg/sounds.json") ?? "") as Record<string, unknown>;
    expect(layout.effects).toEqual([{ cue: "door", clipIds: ["door"] }]);
    expect(layout.music).toBeUndefined();
    expect(layout.greetings).toBeUndefined();
  });
});

describe("the interface's sounds (SCR-1002)", () => {
  it("come with the game, whatever the world sets, and can repeat quickly", () => {
    let now = 0;
    const player = new SoundPlayer(
      soundPlan(layout, clips),
      { muted: false, music: 1, effects: 1, voices: 1 },
      { context: () => undefined, now: () => now, random: () => 0 },
    );
    expect(soundPlan(layout, clips).clips.get("game-app-open")?.length).toBeGreaterThan(0);
    expect(soundPlan(layout, clips).clips.get("game-ui-key")?.length).toBeGreaterThan(0);
    player.ui("app-open");
    player.ui("ui-key");
    now = UI_GAP_MS;
    player.ui("ui-key");
    expect(player.played).toEqual(["app-open", "ui-key", "ui-key"]);
  });
});

describe("the interface's sounds (SCR-1002, SCR-1120)", () => {
  it.each(UI_SOUNDS)("%s has a sound file in the build", (name) => {
    const bytes = builtinBytes(`game-${name}`);
    expect(bytes && audioFileProblem("x.mp3", bytes)).toBeUndefined();
    expect(bytes?.byteLength).toBeGreaterThan(500);
  });
});

describe.runIf(HAS_ELEVENLABS)("Topple & Co.'s voices (SCR-1210)", () => {
  const folder = bundledFolder("preset/topple-and-co");
  const opened =
    folder &&
    openFolder(folder, { now: "2026-12-23T00:00:00Z", appVersion: "t" }, false, undefined, "milo");
  if (opened?.kind !== "world") throw new Error("not opened");
  const plan = worldSounds(opened.world);

  it("gives every NPC and the character the voice their person names", () => {
    for (const c of opened.world.files.setup.npcPlacements)
      expect(
        plan?.voiceOf(c.id, () => 0),
        c.id,
      ).toMatch(/^game-hello-.*-[fm]$/);
    expect(plan?.voiceOf("nell-at-work", () => 0)).toBe("game-hello-energy-f");
    expect(plan?.playerVoice(() => 0)).toBe("game-hello-cheery-m");
  });
});

describe("a sound system that never starts (SCR-2321)", () => {
  it("has its refusals taken, so none goes unhandled", async () => {
    const waiting: ((reason: Error) => void)[] = [];
    const never = (): Promise<void> =>
      new Promise((_, reject) => {
        waiting.push(reject);
      });
    const ctx = {
      state: "suspended",
      resume: never,
      suspend: never,
      close: () => Promise.resolve(),
      createGain: () => ({ gain: { value: 0 }, connect: () => undefined }),
    } as unknown as AudioContext;
    const player = new SoundPlayer(
      soundPlan(undefined, new Map()),
      { muted: false, music: 1, effects: 1, voices: 1 },
      { context: () => ctx, now: () => 0, random: () => 0 },
    );
    player.unlock();
    player.unlock();
    player.setHidden(true);
    player.dispose();
    for (const reject of waiting) reject(new Error("AudioContext is closed."));
    // Vitest fails the run on an unhandled rejection.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(waiting).toHaveLength(3);
  });
});

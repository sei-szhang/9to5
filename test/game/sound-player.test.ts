/** What reaches the speakers: floor music, cues and volumes, on a fake Web Audio. */
import { describe, expect, it } from "vitest";
import { SoundPlayer, type Volumes } from "../../src/game/sound/player";
import type { SoundPlan } from "../../src/game/sound/plan";

interface Source {
  buffer: unknown;
  loop: boolean;
  started: boolean;
  stoppedAt: number | undefined;
  readonly playbackRate: { value: number };
  out: Gain | undefined;
  connect(to: Gain): void;
  start(): void;
  stop(at: number): void;
}

interface Gain {
  readonly gain: {
    value: number;
    setValueAtTime(v: number): void;
    linearRampToValueAtTime(v: number): void;
  };
  out: unknown;
  connect(to: unknown): void;
}

function audio() {
  const sources: Source[] = [];
  const gains: Gain[] = [];
  const context = {
    state: "running",
    currentTime: 10,
    destination: {},
    createGain: () => {
      const node: Gain = {
        gain: {
          value: 1,
          setValueAtTime: () => undefined,
          linearRampToValueAtTime: () => undefined,
        },
        out: undefined,
        connect: (to) => {
          node.out = to;
        },
      };
      gains.push(node);
      return node;
    },
    createBufferSource: () => {
      const source: Source = {
        buffer: undefined,
        loop: false,
        started: false,
        stoppedAt: undefined,
        playbackRate: { value: 1 },
        out: undefined,
        connect: (to) => {
          source.out = to;
        },
        start: () => {
          source.started = true;
        },
        stop: (at) => {
          source.stoppedAt = at;
        },
      };
      sources.push(source);
      return source;
    },
    // A clip decodes to its first byte, so that a test can tell which one plays.
    decodeAudioData: (data: ArrayBuffer) => Promise.resolve(new Uint8Array(data)[0]),
    resume: () => Promise.resolve(),
    suspend: () => Promise.resolve(),
    close: () => Promise.resolve(),
  };
  /** The buses in the order they are made. */
  const bus = (name: "music" | "effects" | "voices") =>
    gains[["music", "effects", "voices"].indexOf(name)];
  return { context: context as unknown as AudioContext, sources, bus };
}

const plan: SoundPlan = {
  clips: new Map([
    ["calm", new Uint8Array([1])],
    ["busy", new Uint8Array([2])],
    ["knock", new Uint8Array([3])],
    ["hello", new Uint8Array([4])],
  ]),
  songOf: () => undefined,
  songs: [],
  effectFiles: [],
  musicOf: (floor) => ({ f1: "calm", f2: "busy", f3: "calm" })[floor],
  effects: () => ["knock"],
  voiceOf: (id) => (id === "devon" ? "hello" : undefined),
  playerVoice: () => "hello",
};

const LOUD: Volumes = { muted: false, music: 0.5, effects: 0.6, voices: 0.7 };

/** Lets decoding finish. */
const decoded = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

function player(volumes: Volumes = LOUD) {
  const fake = audio();
  let now = 0;
  const sound = new SoundPlayer(plan, volumes, {
    context: () => fake.context,
    now: () => now,
    random: () => 0,
  });
  return {
    ...fake,
    sound,
    later: (ms: number) => {
      now += ms;
    },
  };
}

describe("floor music", () => {
  it("loops, carries on between floors that share it, and fades into the next", async () => {
    const p = player();
    p.sound.setFloor("f1");
    p.sound.unlock();
    await decoded();
    p.sound.setFloor("f3");
    await decoded();

    expect(p.sources).toHaveLength(1);
    expect(p.sources[0]).toMatchObject({ buffer: 1, loop: true, started: true });

    p.sound.setFloor("f2");
    await decoded();

    expect(p.sources[0]?.stoppedAt).toBeGreaterThan(10);
    expect(p.sources[1]).toMatchObject({ buffer: 2, loop: true, started: true });
  });

  it("stops on a floor without music", async () => {
    const p = player();
    p.sound.unlock();
    p.sound.setFloor("f1");
    await decoded();

    p.sound.setFloor("roof");

    expect(p.sources[0]?.stoppedAt).toBeDefined();
    expect(p.sources).toHaveLength(1);
  });

  it("does not start a track that decodes after the player has moved on", async () => {
    const p = player();
    p.sound.unlock();

    p.sound.setFloor("f1");
    p.sound.setFloor("f2");
    await decoded();

    expect(p.sources.map((s) => s.buffer)).toEqual([2]);
  });
});

describe("effects and voices", () => {
  it("play into their own bus, at the interface's rate when given", async () => {
    const p = player();
    p.sound.unlock();

    p.sound.cue("door");
    p.sound.greet("devon");
    p.sound.greet("nobody");
    p.sound.say();
    await decoded();

    expect(p.sources.map((s) => [s.buffer, s.out])).toEqual([
      [3, p.bus("effects")],
      [4, p.bus("voices")],
      [4, p.bus("voices")],
    ]);
  });

  it("lets one overheard greeting through at a time", async () => {
    const p = player();
    p.sound.unlock();

    p.sound.overhear("devon");
    p.sound.overhear("devon");
    p.later(3000);
    p.sound.overhear("devon");
    await decoded();

    expect(p.sources).toHaveLength(2);
  });

  it("are not played when muted or turned down to nothing", async () => {
    for (const volumes of [
      { ...LOUD, muted: true },
      { ...LOUD, effects: 0 },
    ]) {
      const p = player(volumes);
      p.sound.unlock();
      p.sound.cue("door");
      await decoded();
      expect(p.sources).toHaveLength(0);
    }
  });

  it("follow the volume settings, and fall silent when muted", () => {
    const p = player();
    p.sound.unlock();
    const levels = () => (["music", "effects", "voices"] as const).map((b) => p.bus(b)?.gain.value);
    expect(levels()).toEqual([0.5, 0.6, 0.7]);

    p.sound.setVolumes({ ...LOUD, muted: true });

    expect(levels()).toEqual([0, 0, 0]);
  });

  it("stay silent once disposed", async () => {
    const p = player();
    p.sound.unlock();
    p.sound.dispose();

    p.sound.unlock();
    p.sound.cue("door");
    await decoded();

    expect(p.sources).toHaveLength(0);
  });
});

/**
 * A real play session (`GameSession`) on a tutorial world, with a fake screen: frames are run by
 * hand, keys and pointers are sent as events. The test file must mock `createRenderer` of
 * `src/render` with {@link renderers}.
 */
import { vi } from "vitest";
import { GameSession } from "../../src/game/session";
import type { SessionOptions } from "../../src/game/session/types";
import { sessionScene, type SessionScene } from "../../src/game/workweek-scene";
import type { World } from "../../src/workweek";
import type { FakeRenderer } from "./fake-renderer";
import { FakeCanvas, event, stubBrowser } from "./screen";

const FRAME_MS = 1000 / 30;

export interface Played {
  readonly session: GameSession;
  readonly scene: SessionScene;
  readonly renderer: FakeRenderer;
  readonly canvas: FakeCanvas;
  readonly minimap: FakeCanvas;
  readonly window: EventTarget;
  readonly document: { hidden: boolean };
  readonly notices: string[];
  /** Runs frames for `seconds` of real time. */
  run(seconds: number): void;
  /** Runs frames until `done`, and fails after `seconds`. */
  until(done: () => boolean, seconds?: number): void;
  key(code: string, down: boolean): void;
  /** Runs until the walk just ordered has ended and the body is at rest. */
  arrive(): void;
  /** Where the player is. */
  at(): readonly [number, number];
}

/** Starts a session; `fake` is the renderer the mocked `createRenderer` handed to it. */
export function play(
  world: World,
  fake: () => FakeRenderer,
  options: Partial<SessionOptions> = {},
): Played {
  const browser = stubBrowser();
  let now = 1000;
  let next: ((at: number) => void) | undefined;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("requestAnimationFrame", (frame: (at: number) => void) => {
    next = frame;
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", () => {
    next = undefined;
  });
  const scene = sessionScene(world, 7, new Map());
  if (!scene) throw new Error("The world has no start computer.");
  const canvas = new FakeCanvas();
  const minimap = new FakeCanvas();
  const notices: string[] = [];
  const session = new GameSession(world.office.spec, {
    canvas: canvas as unknown as HTMLCanvasElement,
    minimap: minimap as unknown as HTMLCanvasElement,
    quality: "low",
    lowWalls: false,
    seed: 7,
    scene,
    dayLengthMinutes: 8,
    onHud: () => undefined,
    onNotice: (text) => notices.push(text),
    ...options,
  });
  session.start();
  const frame = (): void => {
    now += FRAME_MS;
    next?.(now);
  };
  const run = (seconds: number): void => {
    for (let t = 0; t < seconds * 1000; t += FRAME_MS) frame();
  };
  const until = (done: () => boolean, seconds = 60): void => {
    for (let t = 0; t < seconds * 1000; t += FRAME_MS) {
      if (done()) return;
      frame();
    }
    throw new Error(`Still not there after ${String(seconds)} s.`);
  };
  return {
    session,
    scene,
    renderer: fake(),
    canvas,
    minimap,
    window: browser.window,
    document: browser.document,
    notices,
    run,
    until,
    arrive: () => {
      // The order takes a tick to become a walk, and the turn at its end another.
      run(0.2);
      until(() => !session.walking && !session.moving);
      run(0.5);
    },
    key: (code, down) => {
      browser.window.dispatchEvent(event(down ? "keydown" : "keyup", { code }));
    },
    at: () => session.sim.playerTransform().pos,
  };
}

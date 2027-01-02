/**
 * Decisions around the play screen's session: what the loading screen reports, when the floor's
 * music starts, what a lost 3D view says, what the session reads from the run and when auto play
 * has to wait.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { heldMusic, loadSteps, watchGraphics } from "../../src/game/play-screen/loading";
import { assistScreen, runHandlers } from "../../src/game/play-screen/use-session";

afterEach(() => {
  vi.useRealTimers();
});

describe("loading steps", () => {
  function steps() {
    const told: (string | undefined)[] = [];
    return {
      told,
      ...loadSteps({ current: { onLoadStep: (s: string | undefined) => told.push(s) } as never }),
    };
  }

  it("counts the office as loaded only after it has run for five seconds", () => {
    vi.useFakeTimers();
    const s = steps();

    s.at("Building the floor");
    s.settle();
    vi.advanceTimersByTime(4999);
    expect(s.told).toEqual(["Building the floor", "The first seconds"]);

    vi.advanceTimersByTime(1);
    expect(s.told.at(-1)).toBeUndefined();
    expect(s.told).toHaveLength(3);
  });

  it("says nothing more once the screen was left", () => {
    vi.useFakeTimers();
    const s = steps();

    s.settle();
    s.end();
    s.at("Too late");
    s.settle();
    s.end();
    vi.advanceTimersByTime(10_000);

    expect(s.told).toEqual(["The first seconds", undefined]);
  });
});

describe("the floor's music", () => {
  const floor = { t: "floor", floorId: "f1" } as never;
  const click = { t: "door" } as never;

  it("waits for the office to be on screen, while other sounds play at once", () => {
    const heard: unknown[] = [];
    const music = heldMusic((s) => heard.push(s));

    music.hear(floor);
    music.hear(click);
    expect(heard).toEqual([click]);

    music.start();
    expect(heard).toEqual([click, floor]);

    music.hear(floor);
    expect(heard).toEqual([click, floor, floor]);
  });
});

describe("a browser that takes the graphics away", () => {
  it("is logged and told to the player, until the session is dropped", () => {
    const canvas = new EventTarget() as HTMLCanvasElement;
    const logged: string[] = [];
    const told: string[] = [];
    const stop = watchGraphics(canvas, {
      current: {
        onDiagnostic: (t: string) => logged.push(t),
        onNotice: (t: string) => told.push(t),
      } as never,
    });

    canvas.dispatchEvent(new Event("webglcontextlost"));
    expect(logged).toHaveLength(1);
    expect(told[0]).toContain("3D view stopped");

    stop();
    canvas.dispatchEvent(new Event("webglcontextlost"));
    expect(told).toHaveLength(1);
  });
});

describe("what the session reads from the run", () => {
  it("knows the whole building when there is no run", () => {
    const h = runHandlers(undefined);

    expect(h.everythingKnown).toBe(true);
    expect(h.collected("star")).toBe(false);
    expect(h.explored("f1")).toBeUndefined();
  });

  it("counts a find as gone once taken, played past, or out of reach after auto play", () => {
    const gone = (run: object): boolean =>
      runHandlers({
        collected: () => false,
        trophyGone: () => false,
        gainsOff: false,
        ...run,
      } as never).collected("star");

    expect(gone({})).toBe(false);
    expect(gone({ collected: () => true })).toBe(true);
    expect(gone({ trophyGone: () => true })).toBe(true);
    expect(gone({ gainsOff: true })).toBe(true);
  });
});

describe("when auto play has to wait", () => {
  interface Screen {
    readonly overlays?: object;
    readonly ww?: object;
    readonly held?: boolean;
  }

  function screen({ overlays = {}, ww = {}, held = false }: Screen = {}) {
    const o = {
      introOpen: false,
      briefDay: undefined as number | undefined,
      setIntroOpen: vi.fn(),
      setBriefDay: vi.fn(),
      dismissControls: vi.fn(),
      ...overlays,
    };
    const w = { computer: false, modal: undefined as unknown, setModal: vi.fn(), ...ww };
    const s = assistScreen(o as never, w as never, {} as never, undefined, held);
    return { s, o, w };
  }

  it("waits for any window the player has open, but not for a meeting", () => {
    expect(screen().s.busy).toBe(false);
    for (const overlays of [
      { paused: true },
      { sheetOpen: true },
      { exitOpen: true },
      { bigMap: true },
    ])
      expect(screen({ overlays }).s.busy).toBe(true);
    expect(screen({ ww: { computer: true } }).s.busy).toBe(true);
    expect(screen({ ww: { modal: { t: "task" } } }).s.busy).toBe(true);
    expect(screen({ ww: { modal: { t: "meeting" } } }).s.busy).toBe(false);
  });

  it("closes the popups and the meeting it passes", () => {
    const { s, o, w } = screen({
      overlays: { introOpen: true, briefDay: 2 },
      ww: { modal: { t: "meeting" } },
    });

    s.pass();

    expect(o.setIntroOpen).toHaveBeenCalledWith(false);
    expect(o.setBriefDay).toHaveBeenCalledWith(undefined);
    expect(o.dismissControls).toHaveBeenCalled();
    expect(w.setModal).toHaveBeenCalledWith(undefined);
  });

  it("presses nothing away while a popup is still held for the player", () => {
    const { s, o } = screen({ overlays: { introOpen: true }, held: true });

    expect(s.busy).toBe(true);
    s.pass();

    expect(o.setIntroOpen).not.toHaveBeenCalled();
    expect(o.dismissControls).not.toHaveBeenCalled();
  });
});

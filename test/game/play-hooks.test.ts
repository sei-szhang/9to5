/** What using a thing in the office does: which window opens, or what the player is told. */
import { describe, expect, it, vi } from "vitest";
import { spotHandlers } from "../../src/game/play-screen/use-session";

interface Office {
  readonly find?: { readonly first: boolean };
  readonly picture?: boolean;
  readonly path?: { readonly ready: boolean; readonly gone: boolean };
  readonly used?: { task?: { id: string }; got: string[]; kept: string[] };
  readonly task?: boolean;
  readonly home?: boolean;
}

function use(office: Office) {
  const modals: unknown[] = [];
  const told: string[] = [];
  const heard: string[] = [];
  const run = {
    takeCollectible: () => office.find,
    viewPicture: () => office.picture === true,
    trophyPath: () => office.path,
    trophyReady: () => office.path?.ready === true,
    trophyGone: () => office.path?.gone === true,
    useObject: () => office.used,
    objectTask: () => office.task,
    goHome: () => (office.home === undefined ? undefined : { ready: office.home }),
    enterRoom: vi.fn(),
    see: vi.fn(),
  };
  const ww = { run, setModal: (m: unknown) => modals.push(m), openSpot: vi.fn() };
  const sounds = {
    player: { ui: (s: string) => heard.push(s), greet: vi.fn() },
    hear: vi.fn(),
  };
  const handlers = spotHandlers(
    { onNotice: (text: string) => told.push(text) } as never,
    {} as never,
    ww as never,
    sounds as never,
  );
  return { handlers, modals, told, heard, run };
}

describe("using something in the office", () => {
  it("picks up a collectible with its own sound, new or not", () => {
    for (const [first, sound] of [
      [true, "collect-new"],
      [false, "collect-again"],
    ] as const) {
      const p = use({ find: { first } });
      p.handlers.pickup("star");
      expect(p.modals).toEqual([{ t: "collectible", id: "star", first }]);
      expect(p.heard).toEqual([sound]);
    }
  });

  it("opens a picture to be looked at", () => {
    const p = use({ picture: true });

    p.handlers.pickup("poster");

    expect(p.modals).toEqual([{ t: "picture", id: "poster" }]);
  });

  it("opens a trophy only once its path is done", () => {
    const ready = use({ path: { ready: true, gone: false } });
    ready.handlers.pickup("cup");
    expect(ready.modals).toEqual([{ t: "trophy", id: "cup" }]);

    const early = use({ path: { ready: false, gone: false } });
    early.handlers.pickup("cup");
    expect(early.modals).toEqual([]);
    expect(early.told).toEqual(["Finish this path first."]);

    const passed = use({ path: { ready: false, gone: true } });
    passed.handlers.pickup("cup");
    expect(passed.told).toEqual([]);
  });

  it("opens the task played here, or the object's own game", () => {
    const task = use({ used: { task: { id: "t1" }, got: [], kept: [] } });
    task.handlers.pickup("copier");
    expect(task.modals).toEqual([{ t: "task", id: "t1", atPlace: true }]);

    const game = use({ used: { got: [], kept: [] }, task: true });
    game.handlers.pickup("copier");
    expect(game.modals).toEqual([{ t: "object", id: "copier" }]);
  });

  it("says so when there is nothing to take, and only then", () => {
    const empty = use({ used: { got: [], kept: [] } });
    empty.handlers.pickup("shelf");
    expect(empty.told).toEqual(["There is nothing here for your tasks."]);

    for (const used of [
      { got: ["a"], kept: [] },
      { got: [], kept: ["k"] },
    ]) {
      const p = use({ used });
      p.handlers.pickup("shelf");
      expect(p.told).toEqual([]);
    }
  });

  it("asks about leaving at a door out only when the run lets the player go", () => {
    const yes = use({ home: true });
    yes.handlers.openExit();
    expect(yes.modals).toEqual([{ t: "leave" }]);

    for (const home of [false, undefined]) {
      const no = use(home === undefined ? {} : { home });
      no.handlers.openExit();
      expect(no.modals).toEqual([]);
    }
  });

  it("passes rooms entered and people seen on to the run", () => {
    const p = use({});

    p.handlers.enterRoom("f1", "r1");
    p.handlers.see(["devon"]);

    expect(p.run.enterRoom).toHaveBeenCalledWith("f1", "r1");
    expect(p.run.see).toHaveBeenCalledWith(["devon"]);
  });
});

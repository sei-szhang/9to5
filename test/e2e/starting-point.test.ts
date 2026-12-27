/**
 * A world with its own starting point (SCR-2000): the bundled Full World Test, renamed in memory,
 * names its own object, desktop, apps and mark everywhere the computer was named.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atStation, onStation, STATION_USE_M } from "../../src/game/computer";
import { FIRST_TIME_HINT, OWN_FIRST_TIME_HINT } from "../../src/game/intro";
import { sessionScene } from "../../src/game/workweek-scene";
import { HELP_PAGES } from "../../src/game/help-pages";
import {
  checkReferences,
  fillStation,
  loadPackage,
  offeredPerks,
  stationWords,
  type StartingPoint,
  type World,
} from "../../src/workweek";

const DIR = "content/tutorial/full-world-test/";
const PACKAGE = "full-world-test.world";

/** A bakery's order board, as its design names it. */
const BOARD: StartingPoint = {
  name: "order board",
  desktop: "The Slate",
  mark: "🔔",
  apps: {
    inbox: { name: "Order Slips", icon: "📜" },
    help: { name: "Kitchen Notes" },
    ai: { name: "Ask Nutmeg" },
    tasks: { name: "To Bake" },
    directory: { name: "Regulars" },
    leaveWork: { name: "Hang Apron" },
  },
};

type FileReader = Parameters<typeof loadPackage>[0];

const json = (name: string): unknown => JSON.parse(readFileSync(DIR + name, "utf8")) as unknown;
const reader =
  (startingPoint: StartingPoint): FileReader =>
  (name) =>
    name === PACKAGE ? { ...(json(name) as object), startingPoint } : json(name);
const asset = (p: string): Uint8Array => new Uint8Array(readFileSync(DIR + p));

function load(startingPoint: StartingPoint): World {
  const out = loadPackage(reader(startingPoint), PACKAGE, {
    asset,
    now: "2000-01-01T00:00:00.000Z",
    appVersion: "test",
  });
  if (!out.world) throw new Error(JSON.stringify(out.problems));
  return out.world;
}

describe("a world's own starting point", () => {
  it("names itself on the map, overhead and in its perks and help", () => {
    const world = load(BOARD);
    const scene = sessionScene(world, 7, new Map());
    const marker = scene?.markers.find((m) => m.kind === "computer");
    expect(marker?.label).toBe("Your order board");
    expect(marker?.glyph).toBe("🔔");
    expect(scene?.words?.apps.inbox).toBe("Order Slips");

    const words = stationWords(world.files.startingPoint);
    const perks = offeredPerks(world.files.perks, words);
    const remote = perks.find((p) => p.id === "remote-work");
    expect(remote?.text).toBe("Use your order board from anywhere.");
    expect(remote?.icon).toBe("🔔");

    const help = HELP_PAGES.flatMap((p) => [p.title, p.lead, ...p.points])
      .map((t) => fillStation(t, words))
      .join(" ");
    expect(help).toContain("🔔 your order board");
    expect(help).not.toMatch(/computer|Inbox|\{\w+\}/);
    expect(fillStation(OWN_FIRST_TIME_HINT, words)).not.toMatch(/computer| app /);
  });

  it("keeps today's words for whatever it leaves out", () => {
    const words = stationWords({ name: "terminal" });
    expect(words.apps.inbox).toBe("Inbox");
    expect(words.desktop).toBe("Desktop");
    expect(words.mark).toBeUndefined();
    expect(fillStation(FIRST_TIME_HINT)).toContain("Click the computer");
    expect(stationWords({ mark: "@" }).mark).toBeUndefined();
  });

  it("warns about its own texts that still use the old words", () => {
    const found = checkReferences(PACKAGE, reader(BOARD), asset);
    const warnings = found.filter((p) => p.message.includes("this world calls it"));
    expect(warnings.length).toBeGreaterThan(0);
    expect(warnings.every((p) => p.severity === "warning")).toBe(true);
    const plain = checkReferences(PACKAGE, reader({}), asset);
    expect(plain.filter((p) => p.message.includes("this world calls it"))).toEqual([]);
  });

  it("can be an object of any size: the approach point and the whole footprint count", () => {
    const wide = {
      floorId: "f",
      position: [0, 0] as const,
      approach: [0, STATION_USE_M + 1] as const,
      reach: 2,
    };
    expect(atStation(wide, wide.approach)).toBe(true);
    expect(atStation(wide, [STATION_USE_M + 1, 0])).toBe(false);
    expect(onStation(wide, [1.9, 0])).toBe(true);
    expect(onStation(wide, [2.1, 0])).toBe(false);
  });
});

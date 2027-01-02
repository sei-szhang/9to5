import { describe, expect, it } from "vitest";
import {
  hrefFor,
  soundsHref,
  soundsViewOf,
  parseLocation,
  playHref,
  playStartOf,
  playScenarioOf,
  playTestOf,
  testHref,
} from "./router";

describe("router (FR-APP-01)", () => {
  it("parses known routes and defaults to the menu", () => {
    expect(parseLocation("#/settings").route).toBe("settings");
    expect(parseLocation("#about").route).toBe("about");
    expect(parseLocation("#/diagnostics?run=sp1").route).toBe("diagnostics");
    expect(parseLocation("").route).toBe("menu");
    expect(parseLocation("#/nowhere").route).toBe("menu");
  });

  it("builds hashes that parse back to the same route", () => {
    for (const route of ["menu", "play", "plans", "settings", "about", "diagnostics"] as const) {
      expect(parseLocation(hrefFor(route)).route).toBe(route);
    }
  });
});

describe("route parameters (SCR-014)", () => {
  it("parses and builds play links with a building id", () => {
    expect(parseLocation("#/play/preset-floor-1")).toEqual({
      route: "play",
      param: "preset-floor-1",
    });
    expect(parseLocation("#/play")).toEqual({ route: "play", param: undefined });
    expect(parseLocation("#/nowhere/x")).toEqual({ route: "menu", param: undefined });
    const href = hrefFor("play", "a b/c");
    expect(parseLocation(href)).toEqual({ route: "play", param: "a b/c" });
  });
});

describe("play links", () => {
  it("builds play links that still parse to the building", () => {
    const href = playHref("my building");
    expect(parseLocation(href)).toEqual({ route: "play", param: "my building" });
    expect(playScenarioOf(playHref("b1", undefined, "bob"))).toBe("bob");
    expect(playScenarioOf(href)).toBeUndefined();
  });
});

describe("play start room (human feedback 3)", () => {
  it("round-trips floor/room through the play hash", () => {
    const href = playHref("b1", { floorId: "f2", roomId: "r 203/x" });
    expect(playStartOf(href)).toEqual({ floorId: "f2", roomId: "r 203/x" });
    expect(playStartOf(playHref("b1"))).toBeUndefined();
  });
});

describe("blueprint tests", () => {
  it("marks a Test tab run, and no other", () => {
    const start = { floorId: "f1", roomId: "r1" };
    const href = testHref("plan-a", start);
    expect(playTestOf(href)).toBe(true);
    expect(playStartOf(href)).toEqual(start);
    expect(playTestOf(playHref("plan-a", start))).toBe(false);
  });
});

describe("the Studio's links (SCR-2611)", () => {
  it("open a world in the editor on its sounds", () => {
    const href = soundsHref("preset/topple-and-co");
    expect(parseLocation(href)).toEqual({ route: "plans", param: "preset/topple-and-co" });
    expect(soundsViewOf(href)).toBe(true);
    expect(soundsViewOf(hrefFor("plans", "preset/topple-and-co"))).toBe(false);
    expect(parseLocation(hrefFor("studio")).route).toBe("studio");
  });
});

import { describe, expect, it } from "vitest";
import { hrefFor, parseLocation, parseRoute, playHref, playModeOf, playStartOf } from "./router";

describe("router (FR-APP-01)", () => {
  it("parses known routes and defaults to the menu", () => {
    expect(parseRoute("#/settings")).toBe("settings");
    expect(parseRoute("#about")).toBe("about");
    expect(parseRoute("#/diagnostics?run=sp1")).toBe("diagnostics");
    expect(parseRoute("")).toBe("menu");
    expect(parseRoute("#/nowhere")).toBe("menu");
  });

  it("builds hashes that parse back to the same route", () => {
    for (const route of ["menu", "play", "editor", "settings", "about", "diagnostics"] as const) {
      expect(parseRoute(hrefFor(route))).toBe(route);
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

describe("play modes (issue #39)", () => {
  it("reads Free Play from the hash and defaults to Timed", () => {
    expect(playModeOf("#/play/preset-floor-1?mode=free")).toBe("free");
    expect(playModeOf("#/play/preset-floor-1?mode=timed")).toBe("timed");
    expect(playModeOf("#/play/preset-floor-1")).toBe("timed");
  });

  it("builds play links that still parse to the building", () => {
    const href = playHref("my building", "free");
    expect(parseLocation(href)).toEqual({ route: "play", param: "my building" });
    expect(playModeOf(href)).toBe("free");
  });
});

describe("play start room (human feedback 3)", () => {
  it("round-trips floor/room through the play hash", () => {
    const href = playHref("b1", "free", { floorId: "f2", roomId: "r 203/x" });
    expect(playStartOf(href)).toEqual({ floorId: "f2", roomId: "r 203/x" });
    expect(playStartOf(playHref("b1", "timed"))).toBeUndefined();
  });
});

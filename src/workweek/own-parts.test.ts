import { describe, expect, it } from "vitest";
import { forOwnScenario } from "./own-parts";
import type { WorldProblem } from "./types";

const layout = {
  placements: [{ id: "desk", yawDeg: 0 }, { id: "plant" }],
  scenarios: {
    two: { placements: [{ id: "desk", yawDeg: 90 }, { id: "box" }], remove: ["plant"] },
  },
};

function play(scenarioId: string | undefined, doc: unknown = layout) {
  const problems: WorldProblem[] = [];
  const out = forOwnScenario("furnishingLayout", "f.json", doc, scenarioId, problems);
  return { out: out as typeof layout, problems };
}

describe("a scenario's own parts of a shared element", () => {
  it("keeps the defaults for a scenario with nothing of its own", () => {
    expect(play("one").out).toBe(layout);
    expect(play(undefined).out).toBe(layout);
  });

  it("replaces by id, adds and removes", () => {
    const { out, problems } = play("two");
    expect(out.placements).toEqual([{ id: "desk", yawDeg: 90 }, { id: "box" }]);
    expect(problems).toEqual([]);
  });

  it("merges room finishes by room and replaces other fields", () => {
    const room = (spaceId: string, presetId: string) => ({ floorId: "f", spaceId, presetId });
    const doc = {
      defaultPresetId: "plain",
      roomOverrides: [room("a", "red"), room("b", "red")],
      scenarios: { two: { defaultPresetId: "dark", roomOverrides: [room("b", "blue")] } },
    };
    const out = forOwnScenario("finishes", "x.json", doc, "two", []) as typeof doc;
    expect(out.defaultPresetId).toBe("dark");
    expect(out.roomOverrides).toEqual([room("a", "red"), room("b", "blue")]);
  });

  it("reports what is listed twice or not there to remove", () => {
    const doc = {
      placements: [{ id: "desk" }],
      scenarios: { two: { placements: [{ id: "a" }, { id: "a" }], remove: ["gone"] } },
    };
    expect(play("two", doc).problems.map((p) => p.id)).toEqual(["a", "gone"]);
  });
});

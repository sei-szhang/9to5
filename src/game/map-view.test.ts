import { describe, expect, it } from "vitest";
import { toMinimap } from "../render";
import type { FloorModel } from "../world";
import { MAP_MAX_ZOOM, fitPlan, moveView, openZoom, viewPlan } from "./floor-map";

/** A floor 40 m wide and 10 m deep. */
const model = {
  rooms: [
    {
      polygon: [
        [0, 0],
        [40, 0],
        [40, 10],
        [0, 10],
      ],
    },
  ],
} as unknown as FloorModel;

describe("full map zoom (SCR-1590)", () => {
  it("shows the whole floor at zoom 1", () => {
    const { t } = viewPlan(model, 400, 500, { zoom: 1, center: [3, 3] });
    expect(t).toEqual(fitPlan(model, 400, 500));
  });

  it("opens a wide floor in a tall frame zoomed, up to a limit", () => {
    expect(openZoom(model, 400, 600)).toBe(2.2);
    expect(openZoom(model, 848, 248)).toBeCloseTo(1);
  });

  it("stops at the floor's edge and at the largest zoom", () => {
    const { t, view } = viewPlan(model, 400, 500, { zoom: 99, center: [-50, 5] });
    expect(view.zoom).toBe(MAP_MAX_ZOOM);
    expect(toMinimap(t, [0, 0])[0]).toBeCloseTo(24);
  });

  it("keeps the point under the fingers in place while zooming", () => {
    const { t, view } = viewPlan(model, 400, 500, { zoom: 3, center: [20, 5] });
    const at = toMinimap(t, [18, 4]);
    const next = moveView(t, 400, 500, view, at, 1.5, [0, 0]);
    const after = viewPlan(model, 400, 500, next).t;
    expect(toMinimap(after, [18, 4])[0]).toBeCloseTo(at[0]);
  });

  it("drags the floor with the finger", () => {
    const { t, view } = viewPlan(model, 400, 500, { zoom: 3, center: [20, 5] });
    const next = moveView(t, 400, 500, view, [200, 250], 1, [30, 0]);
    const after = viewPlan(model, 400, 500, next).t;
    expect(toMinimap(after, [20, 5])[0]).toBeCloseTo(toMinimap(t, [20, 5])[0] + 30);
  });
});

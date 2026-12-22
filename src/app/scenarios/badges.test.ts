import { describe, expect, it } from "vitest";
import type { ScenarioSummary } from "./analyze";
import { filterRows, rowBadge, scenarioBadge } from "./badges";
import { emptyProgress, markPlayed, parseProgress, resetPp } from "./progress";
import { pickJustPlay } from "../play/just-play";

const row = (id: string, source: ScenarioSummary["source"], modified?: string): ScenarioSummary =>
  ({
    id,
    source,
    variants: [{ id: "v", name: "V" }],
    meta: modified ? { modified } : {},
  }) as unknown as ScenarioSummary;

describe("New and Updated badges", () => {
  it("never played is new", () => {
    expect(scenarioBadge("2026-12-21", undefined)).toBe("new");
    expect(scenarioBadge(undefined, undefined)).toBe("new");
  });
  it("updated after the last play is updated; same day or earlier is not", () => {
    const played = "2026-12-21T10:00:00.000Z";
    expect(scenarioBadge("2026-12-22", played)).toBe("updated");
    expect(scenarioBadge("2026-12-21", played)).toBeUndefined(); // midnight, before the run
    expect(scenarioBadge("2026-12-01", played)).toBeUndefined();
    expect(scenarioBadge(undefined, played)).toBeUndefined();
  });
  it("a same-day change after the last run shows as updated", () => {
    const played = "2026-12-21T10:00:00.000Z";
    expect(scenarioBadge("2026-12-21T10:00:01.000Z", played)).toBe("updated");
    expect(scenarioBadge("2026-12-21T09:59:59.000Z", played)).toBeUndefined();
    expect(scenarioBadge("2026-12-21T10:00:00.000Z", played)).toBeUndefined();
  });
  it("floor plans saved in the browser carry no badge", () => {
    expect(rowBadge(row("b", "saved"), undefined)).toBeUndefined();
    expect(rowBadge(row("p", "preset", "2026-12-21"), undefined)).toBe("new");
  });
  it("last played is stored with progress and survives resets", () => {
    const p = markPlayed(emptyProgress(), "2026-12-21T10:00:00.000Z");
    expect(parseProgress(JSON.stringify(p)).lastPlayed).toBe("2026-12-21T10:00:00.000Z");
    expect(resetPp(p).lastPlayed).toBe("2026-12-21T10:00:00.000Z");
    expect(
      parseProgress(JSON.stringify({ version: 1, ep: 0, best: {} })).lastPlayed,
    ).toBeUndefined();
  });
});

describe("source filters and Just Play", () => {
  const rows = [row("preset/a", "preset"), row("preset/b", "preset"), row("user/c", "user")];
  it("filters by source", () => {
    expect(filterRows(rows, "all")).toHaveLength(3);
    expect(filterRows(rows, "preset").map((r) => r.id)).toEqual(["preset/a", "preset/b"]);
    expect(filterRows(rows, "user").map((r) => r.id)).toEqual(["user/c"]);
  });
  it("Just Play draws only from the filtered rows", () => {
    for (const roll of [0, 0.5, 0.99]) {
      expect(pickJustPlay(filterRows(rows, "user"), () => roll)?.row.id).toBe("user/c");
      expect(pickJustPlay(filterRows(rows, "preset"), () => roll)?.row.id).toMatch(/^preset\//);
    }
    expect(pickJustPlay(filterRows(rows.slice(0, 2), "user"))).toBeUndefined();
  });
});

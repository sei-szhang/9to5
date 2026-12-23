import { describe, expect, it } from "vitest";
import type { ScenarioSummary } from "./analyze";
import { DEFAULT_FILTER, filterRows, rowBadge, scenarioBadge } from "./badges";
import { emptyProgress, markPlayed, parseProgress, resetPp } from "./progress";
import { pickRandomPlay } from "../play/random-play";

const row = (
  id: string,
  source: ScenarioSummary["source"],
  modified?: string,
  premade = false,
): ScenarioSummary =>
  ({
    id,
    source,
    premade,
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
  it("a row never played is badged new", () => {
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

describe("source filters and Random play", () => {
  const rows = [
    row("preset/a", "preset"),
    row("preset/b", "preset", undefined, true),
    row("user/c", "user", undefined, true),
    row("user/d", "user"),
  ];
  const ids = (f: Parameters<typeof filterRows>[1]): string[] =>
    filterRows(rows, f).map((r) => r.id);
  it("splits built-in scenarios into test and premade; everything else is yours", () => {
    expect(ids("all")).toHaveLength(4);
    expect(ids("test")).toEqual(["preset/a"]);
    expect(ids("premade")).toEqual(["preset/b"]);
    expect(ids("user")).toEqual(["user/c", "user/d"]);
    expect(DEFAULT_FILTER).toBe("premade");
  });
  it("Random play draws only from the filtered rows", () => {
    for (const roll of [0, 0.5, 0.99]) {
      expect(pickRandomPlay(filterRows(rows, "user"), () => roll)?.row.id).not.toMatch(/^preset/);
      expect(pickRandomPlay(filterRows(rows, "premade"), () => roll)?.row.id).toBe("preset/b");
    }
    expect(pickRandomPlay([])).toBeUndefined();
  });
});
